-- Additive candidate for staging. Does not replace the unknown hosted delete_story.
alter table public.story_members add column if not exists person_ids uuid[];
create or replace function public.keep_person_ids() returns trigger
language plpgsql set search_path = public as $$
declare prev uuid[] := '{}';
begin
  if tg_op='UPDATE' then prev := coalesce(old.person_ids,'{}'); end if;
  new.person_ids := array(select coalesce(prev[i],gen_random_uuid()) from generate_series(1,new.share_units) i order by i);
  return new;
end $$;
drop trigger if exists keep_person_ids on public.story_members;
create trigger keep_person_ids before insert or update of share_units, person_ids on public.story_members
for each row execute function public.keep_person_ids();
update public.story_members set person_ids='{}' where person_ids is null;
alter table public.expenses add column if not exists person_shares jsonb,
  add column if not exists split_mode text, add column if not exists request_key text,
  add column if not exists revision integer not null default 0;
create unique index if not exists expense_once on public.expenses(created_by,request_key) where request_key is not null;
-- A legacy client can still update a row. Never present obsolete per-person detail.
create or replace function public.invalidate_detail() returns trigger language plpgsql set search_path=public as $$
begin
  new.revision:=old.revision+1;
  new.person_shares:=null;
  new.split_mode:=null;
  return new;
end $$;
drop trigger if exists bump_expense on public.expenses;
create trigger bump_expense before update of title, amount, paid_by, category on public.expenses
for each row execute function public.invalidate_detail();

create or replace function public.remove_story_v2(target_story_id uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
  perform 1 from public.stories where id=target_story_id and owner_id=auth.uid() for update;
  if not found then raise exception 'Not allowed'; end if;
  delete from public.settlements where story_id=target_story_id;
  delete from public.expense_shares where expense_id in (select id from public.expenses where story_id=target_story_id);
  delete from public.expenses where story_id=target_story_id;
  delete from public.story_members where story_id=target_story_id;
  delete from public.stories where id=target_story_id;
end $$;
revoke all on function public.remove_story_v2(uuid) from public;
grant execute on function public.remove_story_v2(uuid) to authenticated;

create or replace function public.save_expense_v2(sid uuid, eid uuid, expected_revision int, nonce text,
  title_in text, amount_in numeric, category_in text, payer uuid, mode_in text, people jsonb)
returns uuid language plpgsql security definer set search_path=public as $$
declare result uuid; parts jsonb; headcount int;
begin
  perform 1 from public.stories s where s.id=sid and s.status='active'
    and exists(select from public.story_members m where m.user_id=auth.uid() and m.story_id=sid) for update;
  if not found then raise exception 'Not allowed'; end if;
  if nonce is null or length(nonce) not between 8 and 100 then raise exception 'Bad request id'; end if;
  if eid is null then
    select id into result from public.expenses where request_key=nonce and created_by=auth.uid() and story_id=sid;
    if found then
      if not exists(select from public.expenses where id=result and amount=amount_in and person_shares=people
        and title=title_in and paid_by=payer and split_mode=mode_in and category=category_in) then raise exception 'Request already committed'; end if;
      return result;
    end if;
  else
    perform 1 from public.expenses where id=eid and story_id=sid and created_by=auth.uid() and revision=expected_revision for update;
    if not found then raise exception 'Expense changed'; end if;
  end if;
  if mode_in is null or mode_in not in ('custom','equal','itemized') or people is null or jsonb_typeof(people)<>'array'
    or amount_in is null or amount_in not between 1 and 999999999999 or category_in not in ('food','fun','stay','shopping','transport','other')
    or category_in is null or length(trim(coalesce(title_in,''))) not between 1 and 120 then raise exception 'Bad expense'; end if;
  headcount:=jsonb_array_length(people);
  perform 1 from public.story_members where story_id=sid for share;
  if headcount not between 1 and 100 or not exists(select from public.story_members where story_id=sid and id=payer)
    or headcount<>(select count(distinct (a->>'id')::uuid) from jsonb_array_elements(people) a)
    or exists(select from jsonb_array_elements(people) a where
      jsonb_typeof(a->'amount') is distinct from 'number' or (a->>'amount')::numeric<0
      or (a->>'amount')::numeric<>trunc((a->>'amount')::numeric) or length(coalesce(a->>'item',''))>160
      or not exists(select from public.story_members m where m.story_id=sid and m.id=(a->>'memberId')::uuid and (a->>'id')::uuid=any(m.person_ids)))
    or (select sum((a->>'amount')::numeric) from jsonb_array_elements(people) a)<>amount_in
    then raise exception 'Invalid shares'; end if;
  select jsonb_agg(to_jsonb(g)) into parts from (
    select m.id member_id, sum((a->>'amount')::numeric) amount,
      string_agg(coalesce(m.household_members[array_position(m.person_ids,(a->>'id')::uuid)],m.display_name,'عضو')
        || case when coalesce(a->>'item','')='' then '' else ': '||(a->>'item') end,'، ' order by pos) label
    from jsonb_array_elements(people) with ordinality as x(a,pos)
    join public.story_members m on m.id=(a->>'memberId')::uuid
    group by m.id having sum((a->>'amount')::numeric)>0
  ) g;
  if eid is null then
    insert into public.expenses(story_id,title,amount,category,paid_by,created_by,participant_person_count,request_key)
      values(sid,title_in,amount_in,category_in,payer,auth.uid(),headcount,nonce) returning id into result;
  else result:=eid; end if;
  perform public.update_story_expense(result,title_in,amount_in,category_in,payer,parts,headcount);
  update public.expenses set person_shares=people,split_mode=mode_in where id=result;
  return result;
end $$;
revoke all on function public.save_expense_v2(uuid,uuid,int,text,text,numeric,text,uuid,text,jsonb) from public;
grant execute on function public.save_expense_v2(uuid,uuid,int,text,text,numeric,text,uuid,text,jsonb) to authenticated;

-- A correction is an offsetting, linked entry. Historical records stay intact.
alter table public.settlements add column if not exists entered_by uuid references auth.users(id) on delete set null,
  add column if not exists reverses uuid, add column if not exists request_key text;
create unique index if not exists one_correction on public.settlements(reverses) where reverses is not null;
create unique index if not exists settlement_once on public.settlements(entered_by,request_key) where request_key is not null;
create or replace function public.payment_v2(sid uuid, debtor uuid, creditor uuid, value_in numeric, nonce text, correction uuid default null)
returns uuid language plpgsql security definer set search_path=public as $$
declare result uuid; owner_uid uuid; original public.settlements%rowtype; available numeric; who uuid;
begin
  select owner_id into owner_uid from public.stories where id=sid and status in ('active','completed') for update;
  if not found or auth.uid() is null or not exists(select from public.story_members where story_id=sid and user_id=auth.uid())
    or nonce is null or length(nonce) not between 8 and 100 then raise exception 'Not allowed'; end if;
  select id into result from public.settlements where story_id=sid and entered_by=auth.uid() and request_key=nonce;
  if found then
    if not exists(select from public.settlements where id=result and from_member_id=debtor and to_member_id=creditor and amount=value_in and reverses is not distinct from correction)
      then raise exception 'Request already committed'; end if;
    return result;
  end if;
  if value_in is null or value_in<=0 or value_in<>trunc(value_in) or debtor=creditor or
    (select count(*) from public.story_members where story_id=sid and id in (debtor,creditor))<>2 then raise exception 'Bad transfer'; end if;
  if correction is not null then
    select * into original from public.settlements where id=correction and story_id=sid and status='paid' and reverses is null and entered_by=auth.uid();
    if not found or original.amount<>value_in or original.from_member_id<>creditor or original.to_member_id<>debtor then raise exception 'Not allowed'; end if;
  else
    if owner_uid is distinct from auth.uid() and not exists(select from public.story_members where story_id=sid and user_id=auth.uid() and id in (debtor,creditor))
      then raise exception 'Not allowed'; end if;
    if exists(select from public.expenses e where e.story_id=sid and amount is distinct from
      (select sum(s.amount) from public.expense_shares s where s.expense_id=e.id)) then raise exception 'Incomplete ledger'; end if;
    foreach who in array array[debtor,creditor] loop
      select coalesce((select sum(amount) from public.expenses where story_id=sid and paid_by=who),0)
       - coalesce((select sum(s.amount) from public.expense_shares s join public.expenses e on e.id=s.expense_id where e.story_id=sid and s.member_id=who),0)
       + coalesce((select sum(amount) from public.settlements where story_id=sid and from_member_id=who and status='paid'),0)
       - coalesce((select sum(amount) from public.settlements where story_id=sid and to_member_id=who and status='paid'),0) into available;
      if (who=debtor and available > -value_in) or (who=creditor and available < value_in) then raise exception 'Balance changed'; end if;
    end loop;
  end if;
  insert into public.settlements(story_id,from_member_id,to_member_id,amount,status,paid_at,entered_by,reverses,request_key)
    values(sid,debtor,creditor,value_in,'paid',now(),auth.uid(),correction,nonce) returning id into result;
  return result;
end $$;
revoke all on function public.payment_v2(uuid,uuid,uuid,numeric,text,uuid) from public;
grant execute on function public.payment_v2(uuid,uuid,uuid,numeric,text,uuid) to authenticated;

-- Keep the hosted functions' permission checks. A failed household must roll
-- back the entire group. Retrying the same draft returns the existing group.
create table if not exists public.story_requests (
  requester uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nonce uuid not null,
  story_id uuid not null references public.stories(id) on delete cascade,
  primary key(requester, nonce)
);
alter table public.story_requests enable row level security;
revoke all on public.story_requests from public, authenticated;
grant select,insert on public.story_requests to authenticated;
drop policy if exists own_request on public.story_requests;
create policy own_request on public.story_requests for select to authenticated using(requester=auth.uid());
drop policy if exists own_group on public.story_requests;
create policy own_group on public.story_requests for insert to authenticated with check(
  requester=auth.uid() and exists(select from public.stories s where s.id=story_id and s.owner_id=auth.uid())
);
create or replace function public.create_group_v2(draft_id uuid, group_name text, template_in text, owner_names text[], guests jsonb)
returns uuid language plpgsql security invoker set search_path=public as $$
declare sid uuid; mid uuid; guest jsonb; names text[];
begin
  if auth.uid() is null or draft_id is null or jsonb_typeof(guests) is distinct from 'array'
    or jsonb_array_length(guests)>99 then raise exception 'Invalid group'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text||draft_id::text,0));
  select story_id into sid from public.story_requests where requester=auth.uid() and nonce=draft_id;
  if found then return sid; end if;
  sid:=public.create_story(story_name=>group_name, story_template=>template_in, owner_share_units=>cardinality(owner_names));
  perform public.set_current_household_members(sid,owner_names);
  for guest in select value from jsonb_array_elements(guests) loop
    names:=array(select jsonb_array_elements_text(guest));
    mid:=public.add_guest_member(target_story_id=>sid,guest_name=>names[1],guest_share_units=>cardinality(names));
    perform public.set_household_members(mid,names);
  end loop;
  insert into public.story_requests(nonce,story_id) values(draft_id,sid);
  return sid;
end $$;
revoke all on function public.create_group_v2(uuid,text,text,text[],jsonb) from public;
grant execute on function public.create_group_v2(uuid,text,text,text[],jsonb) to authenticated;
