import type { Expense, Member, SettlementPayment } from './settlement';
import { supabase } from './supabase';

export type OnlineStory = {
  id: string;
  name: string;
  template: 'restaurant' | 'trip' | 'cooking' | 'shopping' | 'other';
  ownerId: string;
  inviteCode: string;
  members: Member[];
  expenses: Expense[];
  payments: SettlementPayment[];
  status: 'active' | 'completed';
  completedAt?: string;
};

const COLORS = ['#6652D9', '#FF7A6B', '#4FC7A4', '#F0A83A', '#4E82D8', '#A95AC2'];

function relativeTime(value?: string | null) {
  if (!value) return 'همین حالا';
  const date = new Date(value);
  const today = new Date();
  return date.toDateString() === today.toDateString() ? 'امروز' : date.toLocaleDateString('fa-IR');
}

export async function loadOnlineStories(): Promise<OnlineStory[]> {
  if (!supabase) return [];
  const { data: authData } = await supabase.auth.getSession();
  const currentUserId = authData.session?.user.id;
  if (!currentUserId) return [];

  const { data: storyRows, error: storyError, count: storyCount } = await supabase
    .from('stories')
    .select('id, owner_id, name, template, status, invite_code, completed_at, created_at', {count:'exact'})
    .order('created_at', { ascending: false });
  if (storyError) throw storyError;
  if (storyCount !== storyRows?.length) throw new Error("Incomplete ledger");
  if (!storyRows?.length) return [];

  const storyIds = storyRows.map((row) => row.id);
  const [{ data: memberRows, error: memberError, count: memberCount }, { data: expenseRows, error: expenseError, count: expenseCount }, { data: settlementRows, error: settlementError, count: settlementCount }] = await Promise.all([
    supabase.from('story_members').select('id, story_id, user_id, share_units, member_kind, display_name, household_members, person_ids, joined_at', {count:'exact'}).in('story_id', storyIds),
    supabase.from('expenses').select('id, story_id, title, amount, category, paid_by, participant_person_count, created_at, created_by, person_shares, split_mode, revision', {count:'exact'}).in('story_id', storyIds).order('created_at', { ascending: false }),
    supabase.from('settlements').select('id, story_id, from_member_id, to_member_id, amount, status, paid_at, created_at, entered_by, reverses', {count:'exact'}).in('story_id', storyIds).order('created_at').order('id'),
  ]);
  if (memberError) throw memberError;
  if (memberCount !== memberRows?.length) throw new Error("Incomplete ledger");
  if (expenseError) throw expenseError;
  if (expenseCount !== expenseRows?.length) throw new Error("Incomplete ledger");
  if (settlementError) throw settlementError;
  if (settlementCount !== settlementRows?.length) throw new Error("Incomplete ledger");

  const profileIds = [...new Set((memberRows ?? []).map((row) => row.user_id).filter(Boolean))] as string[];
  const { data: profileRows, error: profileError } = profileIds.length
    ? await supabase.from('profiles').select('id, full_name').in('id', profileIds)
    : { data: [], error: null };
  if (profileError) throw profileError;
  const profileNames = new Map((profileRows ?? []).map((profile) => [profile.id, profile.full_name]));

  const expenseIds = (expenseRows ?? []).map((row) => row.id);
  const { data: shareRows, error: shareError, count: shareCount } = expenseIds.length
    ? await supabase.from('expense_shares').select('expense_id, member_id, amount, item_label', {count:'exact'}).in('expense_id', expenseIds)
    : { data: [], error: null, count: 0 };
  if (shareError) throw shareError;
  if (shareCount !== shareRows?.length) throw new Error("Incomplete ledger");

  return storyRows.map((story) => {
    const storyMembers: Member[] = (memberRows ?? [])
      .filter((row) => row.story_id === story.id)
      .map((row, index) => {
        const displayName = row.member_kind === 'guest' ? row.display_name : (profileNames.get(row.user_id) ?? 'عضو دنگودونگ');
        const count = Math.max(1, Number(row.share_units ?? 1));
        const savedNames = Array.isArray(row.household_members)
          ? row.household_members.map((name: unknown) => String(name).trim()).filter(Boolean).slice(0, count)
          : [];
        const householdMembers = Array.from({ length: count }, (_, personIndex) => (
          (personIndex === 0 && row.member_kind !== 'guest')
            ? displayName
            : (savedNames[personIndex] || (personIndex === 0 ? displayName : `نفر ${personIndex + 1}`))
        ));
        return {
          id: row.id,
          name: displayName,
          color: COLORS[index % COLORS.length],
          isMe: row.user_id === currentUserId,
          shareUnits: count,
          kind: row.member_kind,
          userId: row.user_id ?? undefined,
          householdMembers,
          personIds: row.person_ids,
        };
      });
    const storyExpenses: Expense[] = (expenseRows ?? [])
      .filter((row) => row.story_id === story.id)
      .map((row) => ({
        id: row.id,
        title: row.title,
        people: row.person_shares ?? undefined, splitMode: row.split_mode ?? undefined, revision: row.revision,
        amount: Number(row.amount),
        payerId: row.paid_by,
        category: row.category,
        createdAt: relativeTime(row.created_at),
        createdAtISO: row.created_at ?? undefined,
        createdById: row.created_by ?? undefined,
        participantPersonCount: Math.max(1, Number(row.participant_person_count ?? 1)),
        allocations: (shareRows ?? []).filter((share) => share.expense_id === row.id).map((share) => ({
          memberId: share.member_id,
          amount: Number(share.amount),
          label: share.item_label ?? undefined,
        })),
      }));
    const payments: SettlementPayment[] = (settlementRows ?? [])
      .filter((row) => row.story_id === story.id && row.status === 'paid')
      .map((row) => ({
        id: row.id,
        enteredBy: row.entered_by, reverses:row.reverses,
        fromId: row.from_member_id,
        toId: row.to_member_id,
        amount: Number(row.amount),
        createdAt: relativeTime(row.paid_at ?? row.created_at),
      }));
    return {
      id: story.id,
      name: story.name,
      template: story.template,
      ownerId: story.owner_id,
      inviteCode: story.invite_code,
      members: storyMembers,
      expenses: storyExpenses,
      payments,
      status: story.status,
      completedAt: story.completed_at ? relativeTime(story.completed_at) : undefined,
    };
  });
}

export async function createOnlineStory(
  draftId: string, name: string, template: OnlineStory['template'],
  ownerNames: string[], guests: string[][],
) {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase.rpc('create_group_v2', {
    draft_id: draftId, group_name: name, template_in: template, owner_names: ownerNames, guests,
  });
  if (error) throw error;
  return data as string;
}

export async function addOnlineGuest(storyId: string, name: string, shareUnits: number, householdMembers: string[]) {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase.rpc('add_guest_member', {
    target_story_id: storyId,
    guest_name: name,
    guest_share_units: shareUnits,
  });
  if (error) throw error;
  const { error: householdError } = await supabase.rpc('set_household_members', {
    target_member_id: data,
    member_names: householdMembers,
  });
  if (householdError) throw householdError;
  return data as string;
}

export async function updateOnlineMember(memberId: string, name: string, shareUnits: number, householdMembers: string[]) {
  if (!supabase) throw new Error('Supabase is not configured');
  const { error } = await supabase.rpc('update_story_member', {
    target_member_id: memberId,
    member_display_name: name.trim(),
    member_share_units: shareUnits,
  });
  if (error) throw error;
  const { error: householdError } = await supabase.rpc('set_household_members', {
    target_member_id: memberId,
    member_names: householdMembers,
  });
  if (householdError) throw householdError;
}

export async function deleteOnlineGuest(memberId: string) {
  if (!supabase) throw new Error('Supabase is not configured');
  const { error } = await supabase.rpc('delete_guest_member', { target_member_id: memberId });
  if (error) throw error;
}

export async function deleteOnlineStory(storyId: string) {
  if (!supabase) throw new Error('Supabase is not configured');
  const { error } = await supabase.rpc('remove_story_v2', { target_story_id: storyId });
  if (error) throw error;
}

export async function joinOnlineStory(inviteCode: string, shareUnits: number, householdMembers: string[]) {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase.rpc('join_story_by_code', {
    join_code: inviteCode.trim().toUpperCase(),
    member_share_units: shareUnits,
  });
  if (error) throw error;
  const { error: householdError } = await supabase.rpc('set_current_household_members', {
    target_story_id: data,
    member_names: householdMembers,
  });
  if (householdError) throw householdError;
  return data as string;
}

export async function saveOnlineExpense(storyId: string, expense: Expense, nonce: string, previous?: Expense | null) {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase.rpc('save_expense_v2', {
    sid: storyId, eid: previous?.id ?? null, expected_revision: previous?.revision ?? null,
    nonce, title_in: expense.title, amount_in: expense.amount, category_in: expense.category ?? 'other',
    payer: expense.payerId, mode_in: expense.splitMode, people: expense.people,
  });
  if (error) throw error;
  return data as string;
}

/** Card numbers of the story's registered members, keyed by member id. */
export async function loadStoryMemberCards(storyId: string): Promise<Record<string, string>> {
  if (!supabase) return {};
  const { data, error } = await supabase.rpc('story_member_cards', { target_story_id: storyId });
  if (error) throw error;
  const cards: Record<string, string> = {};
  for (const row of (data ?? []) as Array<{ member_id: string; card_number: string }>) {
    if (row.member_id && row.card_number) cards[row.member_id] = row.card_number;
  }
  return cards;
}

export async function deleteOnlineExpense(expenseId: string) {
  if (!supabase) throw new Error('Supabase is not configured');
  const { error } = await supabase.rpc('delete_story_expense', { target_expense_id: expenseId });
  if (error) throw error;
}

export async function completeOnlineStory(storyId: string) {
  if (!supabase) throw new Error('Supabase is not configured');
  const { error } = await supabase.rpc('complete_story', { target_story_id: storyId });
  if (error) throw error;
}

export async function recordOnlinePayment(storyId: string, transfer: SettlementPayment | import('./settlement').Transfer, nonce:string) {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data,error }=await supabase.rpc('payment_v2',{
    sid:storyId, debtor:transfer.fromId, creditor:transfer.toId, value_in:transfer.amount, nonce, correction:transfer.reverses ?? null
  });
  if(error) throw error;
  return data as string;
}

export function subscribeToStoryChanges(onChange: () => void) {
  if (!supabase) return () => undefined;
  const client = supabase;
  const channel = client
    .channel('dongo-story-sync')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'stories' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'story_members' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'expense_shares' }, onChange)
    // Settlements drive balances and notifications too; without this channel a
    // payment recorded by one member never reaches the other devices.
    .on('postgres_changes', { event: '*', schema: 'public', table: 'settlements' }, onChange)
    .subscribe();
  return () => { void client.removeChannel(channel); };
}
