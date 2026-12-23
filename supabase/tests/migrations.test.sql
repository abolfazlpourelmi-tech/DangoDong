-- Executable statement of the access rules the migrations are supposed to
-- enforce. Every assertion raises on failure, so with ON_ERROR_STOP the runner
-- exits non-zero the moment a rule stops holding.
--
-- Run with supabase/tests/run.sh — it applies schema-stub.sql, then every
-- migration in order, then this file.

\set ON_ERROR_STOP on

create or replace function pg_temp.ok(condition boolean, label text) returns void
language plpgsql as $$
begin
  if condition then
    raise notice 'PASS  %', label;
  else
    raise exception 'FAIL  %', label;
  end if;
end $$;

-- Asserts that a call is refused. A statement that succeeds is the failure.
create or replace function pg_temp.denies(statement text, label text) returns void
language plpgsql as $$
begin
  begin
    execute statement;
  exception when others then
    raise notice 'PASS  % — refused with: %', label, sqlerrm;
    return;
  end;
  raise exception 'FAIL  % — the call went through', label;
end $$;

-- ---------------------------------------------------------------- fixtures --
-- Two account holders and one guest, sharing a single story.
insert into auth.users (id) values
  ('11111111-1111-1111-1111-111111111111'),
  ('22222222-2222-2222-2222-222222222222');

insert into public.profiles (id, full_name, phone) values
  ('11111111-1111-1111-1111-111111111111', 'کاربر الف', '+989120000001'),
  ('22222222-2222-2222-2222-222222222222', 'کاربر ب', '+989120000002');

insert into public.payment_methods (user_id, card_number) values
  ('11111111-1111-1111-1111-111111111111', '6219861012345678'),
  ('22222222-2222-2222-2222-222222222222', '   ');  -- whitespace must count as "no card"

insert into public.stories (id, owner_id, name, template, invite_code) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'سفر', 'trip', 'CODE1234');

insert into public.story_members (id, story_id, user_id, member_kind, display_name) values
  ('bbbbbbbb-0000-0000-0000-00000000000a', 'aaaaaaaa-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'registered', null),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'aaaaaaaa-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'registered', null),
  ('bbbbbbbb-0000-0000-0000-00000000000c', 'aaaaaaaa-0000-0000-0000-000000000001', null, 'guest', 'مهمان');

set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

insert into public.expenses (id, story_id, title, amount, category, paid_by, participant_person_count)
values ('cccccccc-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'شام', 300, 'food', 'bbbbbbbb-0000-0000-0000-00000000000a', 3);

insert into public.expense_shares (expense_id, member_id, amount) values
  ('cccccccc-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-00000000000a', 100),
  ('cccccccc-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-00000000000b', 100),
  ('cccccccc-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-00000000000c', 100);

-- --------------------------------------------------- expense authorship --
select pg_temp.ok(
  (select created_by = '11111111-1111-1111-1111-111111111111'
   from public.expenses where id = 'cccccccc-0000-0000-0000-000000000001'),
  'the insert trigger records who created the expense');

select public.update_story_expense(
  'cccccccc-0000-0000-0000-000000000001', 'ناهار', 300, 'food',
  'bbbbbbbb-0000-0000-0000-00000000000a',
  '[{"member_id":"bbbbbbbb-0000-0000-0000-00000000000a","amount":150,"label":"الف"},
    {"member_id":"bbbbbbbb-0000-0000-0000-00000000000b","amount":150,"label":"ب"}]'::jsonb,
  2);

select pg_temp.ok(
  (select title = 'ناهار' and amount = 300 and participant_person_count = 2
   from public.expenses where id = 'cccccccc-0000-0000-0000-000000000001'),
  'the author can edit the expense');

select pg_temp.ok(
  (select count(*) = 2 and sum(amount) = 300
   from public.expense_shares where expense_id = 'cccccccc-0000-0000-0000-000000000001'),
  'editing replaces the shares rather than appending to them');

select pg_temp.denies($$
  select public.update_story_expense(
    'cccccccc-0000-0000-0000-000000000001', 'ناهار', 300, 'food',
    'bbbbbbbb-0000-0000-0000-00000000000a',
    '[{"member_id":"bbbbbbbb-0000-0000-0000-00000000000a","amount":10}]'::jsonb, 1)
$$, 'shares that do not add up to the total are rejected');

select pg_temp.denies($$
  select public.update_story_expense(
    'cccccccc-0000-0000-0000-000000000001', 'ناهار', 300, 'food',
    'bbbbbbbb-0000-0000-0000-00000000000a',
    '[{"member_id":"bbbbbbbb-0000-0000-0000-00000000000a","amount":150},
      {"member_id":"dddddddd-0000-0000-0000-00000000000d","amount":150}]'::jsonb, 2)
$$, 'a share pointing outside the story is rejected');

select pg_temp.denies($$
  select public.update_story_expense(
    'cccccccc-0000-0000-0000-000000000001', '', 300, 'food',
    'bbbbbbbb-0000-0000-0000-00000000000a',
    '[{"member_id":"bbbbbbbb-0000-0000-0000-00000000000a","amount":300}]'::jsonb, 1)
$$, 'an empty title is rejected');

-- ------------------------------------------------------ other people --
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

select pg_temp.denies($$
  select public.update_story_expense(
    'cccccccc-0000-0000-0000-000000000001', 'دستکاری', 300, 'food',
    'bbbbbbbb-0000-0000-0000-00000000000a',
    '[{"member_id":"bbbbbbbb-0000-0000-0000-00000000000a","amount":300}]'::jsonb, 1)
$$, 'someone who did not record the expense cannot edit it');

select pg_temp.denies(
  $$select public.delete_story_expense('cccccccc-0000-0000-0000-000000000001')$$,
  'someone who did not record the expense cannot delete it');

-- ----------------------------------------------------------- card lookup --
select pg_temp.ok(
  (select count(*) = 1
          and bool_and(member_id = 'bbbbbbbb-0000-0000-0000-00000000000a')
          and bool_and(card_number = '6219861012345678')
   from public.story_member_cards('aaaaaaaa-0000-0000-0000-000000000001')),
  'a co-member sees real cards, and blank ones are withheld');

set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
select pg_temp.denies(
  $$select * from public.story_member_cards('aaaaaaaa-0000-0000-0000-000000000001')$$,
  'someone outside the story cannot read its cards');

-- ------------------------------------------------------ completed stories --
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
update public.stories set status = 'completed' where id = 'aaaaaaaa-0000-0000-0000-000000000001';

select pg_temp.denies(
  $$select public.delete_story_expense('cccccccc-0000-0000-0000-000000000001')$$,
  'a completed story is frozen even for the author');

update public.stories set status = 'active' where id = 'aaaaaaaa-0000-0000-0000-000000000001';

-- ---------------------------------------------------------------- delete --
select public.delete_story_expense('cccccccc-0000-0000-0000-000000000001');

select pg_temp.ok(
  (select count(*) = 0 from public.expenses where id = 'cccccccc-0000-0000-0000-000000000001')
  and (select count(*) = 0 from public.expense_shares where expense_id = 'cccccccc-0000-0000-0000-000000000001'),
  'deleting an expense takes its shares with it');

-- ------------------------------------------------------------ legacy rows --
-- Expenses that predate the migration have no author and must stay read-only.
insert into public.expenses (id, story_id, title, amount, paid_by)
values ('cccccccc-0000-0000-0000-000000000009', 'aaaaaaaa-0000-0000-0000-000000000001', 'قدیمی', 50, 'bbbbbbbb-0000-0000-0000-00000000000a');
update public.expenses set created_by = null where id = 'cccccccc-0000-0000-0000-000000000009';

select pg_temp.denies(
  $$select public.delete_story_expense('cccccccc-0000-0000-0000-000000000009')$$,
  'an expense with no recorded author cannot be deleted by anyone');

select pg_temp.denies($$
  select public.update_story_expense(
    'cccccccc-0000-0000-0000-000000000009', 'تغییر', 50, 'food',
    'bbbbbbbb-0000-0000-0000-00000000000a',
    '[{"member_id":"bbbbbbbb-0000-0000-0000-00000000000a","amount":50}]'::jsonb, 1)
$$, 'an expense with no recorded author cannot be edited by anyone');

-- ------------------------------------------------- removing a guest --
-- A guest nobody has spent anything on can be taken back out again.
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
insert into public.story_members (id, story_id, user_id, member_kind, display_name)
values ('bbbbbbbb-0000-0000-0000-00000000000d', 'aaaaaaaa-0000-0000-0000-000000000001', null, 'guest', 'اشتباهی');

select public.delete_guest_member('bbbbbbbb-0000-0000-0000-00000000000d');
select pg_temp.ok(
  (select count(*) = 0 from public.story_members where id = 'bbbbbbbb-0000-0000-0000-00000000000d'),
  'the story owner can remove a guest who has no expenses');

-- By this point the fixture expense has been edited and deleted by the tests
-- above, so a guest with a live share has to be built here rather than assumed.
insert into public.story_members (id, story_id, user_id, member_kind, display_name)
values ('bbbbbbbb-0000-0000-0000-00000000000f', 'aaaaaaaa-0000-0000-0000-000000000001', null, 'guest', 'مهمان خرج‌دار');

insert into public.expenses (id, story_id, title, amount, category, paid_by, participant_person_count)
values ('cccccccc-0000-0000-0000-00000000000f', 'aaaaaaaa-0000-0000-0000-000000000001', 'ناهار', 200, 'food', 'bbbbbbbb-0000-0000-0000-00000000000a', 2);

insert into public.expense_shares (expense_id, member_id, amount) values
  ('cccccccc-0000-0000-0000-00000000000f', 'bbbbbbbb-0000-0000-0000-00000000000a', 100),
  ('cccccccc-0000-0000-0000-00000000000f', 'bbbbbbbb-0000-0000-0000-00000000000f', 100);

-- Removing them would leave money allocated to a member that no longer exists.
select pg_temp.denies(
  $$select public.delete_guest_member('bbbbbbbb-0000-0000-0000-00000000000f')$$,
  'a guest with a share in an expense cannot be removed');

-- Same for a guest who paid for something, rather than owing for it.
insert into public.story_members (id, story_id, user_id, member_kind, display_name)
values ('bbbbbbbb-0000-0000-0000-000000000010', 'aaaaaaaa-0000-0000-0000-000000000001', null, 'guest', 'مهمان پرداخت‌کننده');

insert into public.expenses (id, story_id, title, amount, category, paid_by, participant_person_count)
values ('cccccccc-0000-0000-0000-000000000010', 'aaaaaaaa-0000-0000-0000-000000000001', 'بنزین', 80, 'transport', 'bbbbbbbb-0000-0000-0000-000000000010', 1);

select pg_temp.denies(
  $$select public.delete_guest_member('bbbbbbbb-0000-0000-0000-000000000010')$$,
  'a guest who paid for an expense cannot be removed');

-- And for a guest who already appears in a recorded settlement.
insert into public.story_members (id, story_id, user_id, member_kind, display_name)
values ('bbbbbbbb-0000-0000-0000-000000000011', 'aaaaaaaa-0000-0000-0000-000000000001', null, 'guest', 'مهمان تسویه‌شده');

insert into public.settlements (story_id, from_member_id, to_member_id, amount)
values ('aaaaaaaa-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-000000000011', 'bbbbbbbb-0000-0000-0000-00000000000a', 40);

select pg_temp.denies(
  $$select public.delete_guest_member('bbbbbbbb-0000-0000-0000-000000000011')$$,
  'a guest who appears in a settlement cannot be removed');

select pg_temp.denies(
  $$select public.delete_guest_member('bbbbbbbb-0000-0000-0000-00000000000b')$$,
  'a member who is a real account holder cannot be removed this way');

-- Someone in the story who does not own it.
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
insert into public.story_members (id, story_id, user_id, member_kind, display_name)
values ('bbbbbbbb-0000-0000-0000-00000000000e', 'aaaaaaaa-0000-0000-0000-000000000001', null, 'guest', 'مهمان دوم');

select pg_temp.denies(
  $$select public.delete_guest_member('bbbbbbbb-0000-0000-0000-00000000000e')$$,
  'a member who does not own the story cannot remove a guest');

-- A closed story is a record, not a working document.
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
update public.stories set status = 'completed' where id = 'aaaaaaaa-0000-0000-0000-000000000001';
select pg_temp.denies(
  $$select public.delete_guest_member('bbbbbbbb-0000-0000-0000-00000000000e')$$,
  'a guest cannot be removed from a story that has been closed');
update public.stories set status = 'active' where id = 'aaaaaaaa-0000-0000-0000-000000000001';

-- ----------------------------------------------------------- signed out --
set request.jwt.claim.sub = '';
select pg_temp.denies(
  $$select * from public.story_member_cards('aaaaaaaa-0000-0000-0000-000000000001')$$,
  'an unauthenticated caller is refused');

select pg_temp.denies(
  $$select public.delete_guest_member('bbbbbbbb-0000-0000-0000-00000000000e')$$,
  'an unauthenticated caller cannot remove a guest');

-- Ledger v2. A late constraint failure must roll back earlier deletes.
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
do $$
declare
  sid uuid:='aaaaaaaa-0000-0000-0000-000000000001';
  m uuid:='bbbbbbbb-0000-0000-0000-00000000000c';
  payer uuid:='bbbbbbbb-0000-0000-0000-00000000000a';
  ids uuid[]; parts jsonb; eid uuid;
begin
  update public.story_members set household_members=array['سارا','مهدی'],share_units=2 where id=m returning person_ids into ids;
  parts:=jsonb_build_array(jsonb_build_object('id',ids[1],'memberId',m,'amount',20000),jsonb_build_object('id',ids[2],'memberId',m,'amount',80000));
  eid:=public.save_expense_v2(sid,null,null,'test-request','شام',100000,'food',payer,'custom',parts);
  perform pg_temp.ok(eid=public.save_expense_v2(sid,null,null,'test-request','شام',100000,'food',payer,'custom',parts),'retry returns same expense');
  perform pg_temp.ok((select person_shares=parts and revision=1 from public.expenses where id=eid),'preserve person shares');
  perform pg_temp.ok((select sum(amount)=100000 from public.expense_shares where expense_id=eid),'account shares sum');
  perform public.save_expense_v2(sid,eid,1,'test-edit','ویرایش',100000,'food',payer,'custom',parts);
  perform pg_temp.denies(format('select public.save_expense_v2(%L,%L,1,%L,%L,100000,%L,%L,%L,%L)',sid,eid,'test-edit','شام','food',payer,'custom',parts),'reject stale edit');
  perform pg_temp.denies(format('select public.save_expense_v2(%L,null,null,%L,%L,20000,%L,%L,%L,%L)',sid,'test-invalid','شام','food',payer,'custom',parts),'reject misallocated expense');
end $$;

do $$
declare sid uuid:=gen_random_uuid(); a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); e uuid:=gen_random_uuid(); pid uuid;
begin
 insert into public.stories(id,owner_id,name,template) values(sid,auth.uid(),'آزمون','trip');
 insert into public.story_members(id,user_id,story_id) values(a,auth.uid(),sid),(b,'22222222-2222-2222-2222-222222222222',sid);
 insert into public.expenses(id,story_id,title,amount,paid_by) values(e,sid,'test',200,a);
 insert into public.expense_shares(expense_id,member_id,amount) values(e,b,200);
 update public.stories set status='completed' where id=sid;
 pid:=public.payment_v2(sid,b,a,200,'test-payment');
 perform pg_temp.ok(public.payment_v2(sid,b,a,200,'test-payment')=pid,'payment retry returns same record');
 perform pg_temp.denies(format('select public.payment_v2(%L,%L,%L,200,%L)',sid,b,a,'duplicate'),'stale payment refused');
 perform public.payment_v2(sid,a,b,200,'correction',pid);
 perform pg_temp.denies(format('select public.payment_v2(%L,%L,%L,200,%L,%L)',sid,a,b,'duplicate',pid),'no double correction');
 perform public.payment_v2(sid,b,a,200,'after-correction');
 perform public.remove_story_v2(sid);
end $$;
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select pg_temp.denies($$select public.remove_story_v2('aaaaaaaa-0000-0000-0000-000000000001')$$,'nonowner cannot delete story');
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
create table public.test_blocker (sid uuid references public.stories(id));
insert into public.test_blocker select id from public.stories;
select pg_temp.denies($$select public.remove_story_v2('aaaaaaaa-0000-0000-0000-000000000001')$$,'late failure');
select pg_temp.ok(exists(select from public.expense_shares) and exists(select from public.settlements),'late failure rolls everything back');
drop table public.test_blocker;
select public.remove_story_v2('aaaaaaaa-0000-0000-0000-000000000001');
select pg_temp.ok(not exists(select from public.expenses) and not exists(select from public.story_members) and not exists(select from public.settlements) and not exists(select from public.expense_shares),'delete entire group with dependent rows');

do $$
declare draft uuid:=gen_random_uuid(); sid uuid;
begin
  perform pg_temp.denies(format('select public.create_group_v2(%L,%L,%L,array[%L],%L)',draft,'شام','restaurant','سارا','[["رضا"],["ع"]]'),'bad last guest cancels group');
  perform pg_temp.ok(not exists(select from public.stories where name='شام'),'no partial group');
  sid:=public.create_group_v2(draft,'شام','restaurant',array['سارا'],'[["رضا","آرزو"],["علی"]]');
  perform pg_temp.ok(public.create_group_v2(draft,'شام','restaurant',array['سارا'],'[["رضا","آرزو"],["علی"]]')=sid,'no duplicate group on retry');
  perform pg_temp.ok((select count(*)=3 and sum(share_units)=4 from public.story_members where story_id=sid),'all households present');
  perform public.remove_story_v2(sid);
  perform pg_temp.ok(not exists(select from public.story_requests where nonce=draft),'clears request with group');
end $$;
