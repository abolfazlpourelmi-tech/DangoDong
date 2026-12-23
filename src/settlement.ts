export type Member = {
  id: string;
  name: string;
  color: string;
  isMe?: boolean;
  shareUnits?: number;
  kind?: 'registered' | 'guest';
  userId?: string;
  householdMembers?: string[];
  personIds?: string[];
};

export type ExpenseCategory = 'stay' | 'food' | 'transport' | 'shopping' | 'fun' | 'other';

export type Expense = {
  id: string;
  title: string;
  amount: number;
  payerId: string;
  participantIds?: string[];
  allocations?: ExpenseAllocation[];
  createdAt: string;
  /** Raw ISO timestamp from the server; used for time-based filters. */
  createdAtISO?: string;
  /** auth user id of whoever recorded it; only they may edit or delete it. */
  createdById?: string;
  category?: ExpenseCategory;
  participantPersonCount?: number;
  splitMode?: 'equal' | 'custom' | 'itemized';
  people?: PersonShare[];
  revision?: number;
};

export type PersonShare = { id: string; memberId: string; amount: number; item?: string };

export function restorePeople(saved: PersonShare[], current: {id:string; memberId:string}[]) {
  const ids = new Set<string>();
  for (const p of saved) {
    if (ids.has(p.id) || !current.some(c => c.id === p.id && c.memberId === p.memberId)) return null;
    ids.add(p.id);
  }
  return { chosen: [...ids], shares: Object.fromEntries(saved.map(p => [p.id, String(p.amount)])),
    items: Object.fromEntries(saved.map(p => [p.id, p.item ?? ''])) };
}

export type ExpenseAllocation = {
  memberId: string;
  amount: number;
  label?: string;
};

export type Balance = {
  memberId: string;
  amount: number;
};

export type Transfer = {
  reverses?: string;
  enteredBy?: string;
  fromId: string;
  toId: string;
  amount: number;
};

export type SettlementPayment = Transfer & {
  id: string;
  createdAt: string;
};

const WEEK_IN_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Expenses only carry a human-readable `createdAt` label, so time filters have
 * to read the raw server timestamp. Rows without one (optimistic local entries)
 * are treated as brand new so they never disappear from the list.
 */
export function isFromLastWeek(expense: Expense, now: number = Date.now()): boolean {
  if (!expense.createdAtISO) return true;
  const createdAt = new Date(expense.createdAtISO).getTime();
  if (Number.isNaN(createdAt)) return true;
  return now - createdAt <= WEEK_IN_MS;
}

/**
 * Allocations are stored per account, with the participating person names kept
 * in the label ("سارا، مهدی" or "سارا: پاستا"). Editing an expense has to turn
 * that label back into the people it came from. If the label carries nothing
 * usable, every person on the account is assumed to have taken part.
 */
export function matchAllocationParticipants<T extends { id: string; name: string }>(
  label: string | undefined,
  people: T[],
): Array<{ person: T; item?: string }> {
  const parts = (label ?? '').split('،').map((part) => part.trim()).filter(Boolean);
  if (!parts.length) return people.map((person) => ({ person }));

  const matched = people.flatMap((person) => {
    const itemPart = parts.find((part) => part.startsWith(`${person.name}: `));
    if (itemPart) return [{ person, item: itemPart.slice(person.name.length + 2) }];
    return parts.includes(person.name) ? [{ person }] : [];
  });

  return matched.length ? matched : people.map((person) => ({ person }));
}

export function allocateByWeight(
  amount: number,
  participants: Array<{ memberId: string; weight: number }>,
): ExpenseAllocation[] {
  const validParticipants = participants.filter((participant) => participant.weight > 0);
  const totalWeight = validParticipants.reduce((sum, participant) => sum + participant.weight, 0);
  if (amount <= 0 || totalWeight <= 0) return [];

  const basePerUnit = Math.floor(amount / totalWeight);
  let remainder = amount - basePerUnit * totalWeight;

  return validParticipants.map((participant) => {
    const extra = Math.min(remainder, participant.weight);
    remainder -= extra;
    return {
      memberId: participant.memberId,
      amount: basePerUnit * participant.weight + extra,
    };
  });
}

export function applySettlementPayments(
  balances: Balance[],
  payments: SettlementPayment[],
): Balance[] {
  const adjusted = new Map(balances.map((balance) => [balance.memberId, balance.amount]));
  for (const payment of payments) {
    if (payment.amount <= 0 || !adjusted.has(payment.fromId) || !adjusted.has(payment.toId)) continue;
    adjusted.set(payment.fromId, (adjusted.get(payment.fromId) ?? 0) + payment.amount);
    adjusted.set(payment.toId, (adjusted.get(payment.toId) ?? 0) - payment.amount);
  }
  return balances.map((balance) => ({
    memberId: balance.memberId,
    amount: adjusted.get(balance.memberId) ?? balance.amount,
  }));
}

export function calculateBalances(members: Member[], expenses: Expense[]): Balance[] {
  const balances = new Map(members.map((member) => [member.id, 0]));

  for (const expense of expenses) {
    if (!balances.has(expense.payerId)) continue;

    const validAllocations = expense.allocations?.filter((allocation) => (
      balances.has(allocation.memberId) && allocation.amount >= 0
    ));

    if (validAllocations?.length) {
      const allocatedTotal = validAllocations.reduce((sum, allocation) => sum + allocation.amount, 0);
      if (allocatedTotal !== expense.amount) continue;

      balances.set(expense.payerId, (balances.get(expense.payerId) ?? 0) + expense.amount);
      for (const allocation of validAllocations) {
        balances.set(
          allocation.memberId,
          (balances.get(allocation.memberId) ?? 0) - allocation.amount,
        );
      }
      continue;
    }

    const participants = (expense.participantIds ?? []).filter((id) => balances.has(id));
    if (!participants.length) continue;

    balances.set(expense.payerId, (balances.get(expense.payerId) ?? 0) + expense.amount);

    const baseShare = Math.floor(expense.amount / participants.length);
    let remainder = expense.amount - baseShare * participants.length;

    for (const participantId of participants) {
      const share = baseShare + (remainder > 0 ? 1 : 0);
      remainder = Math.max(0, remainder - 1);
      balances.set(participantId, (balances.get(participantId) ?? 0) - share);
    }
  }

  return members.map((member) => ({
    memberId: member.id,
    amount: balances.get(member.id) ?? 0,
  }));
}


/** Fail closed when a realtime snapshot contains just part of a write. */
export function ledgerComplete(members: Member[], expenses: Expense[], payments: SettlementPayment[]) {
  const ids = new Set(members.map(m => m.id));
  const valid = (n: number) => Number.isSafeInteger(n) && n >= 0;
  return members.length > 0 && ids.size === members.length &&
    valid([...expenses, ...payments].reduce((s, row) => s + row.amount, 0)) &&
    expenses.every(e => ids.has(e.payerId) && valid(e.amount) && e.amount > 0 &&
      e.allocations?.length && e.allocations.every(a => ids.has(a.memberId) && valid(a.amount)) &&
      e.allocations.reduce((s, a) => s + a.amount, 0) === e.amount) &&
    payments.every(p => ids.has(p.fromId) && ids.has(p.toId) && p.fromId !== p.toId && valid(p.amount) && p.amount > 0);
}

export function createSettlement(balances: Balance[]): Transfer[] {
  const rows = balances.filter(b => b.amount !== 0).sort((a,b) => a.memberId < b.memberId ? -1 : a.memberId > b.memberId ? 1 : 0);
  if (!rows.length || rows.some(b => !Number.isSafeInteger(b.amount)) ||
      rows.reduce((sum,b) => sum + b.amount, 0) !== 0) return [];
  if (rows.length > 12) return createGreedySettlement(rows);

  // Each connected payment component sums to zero and costs at least k-1
  // edges. Maximize the number of zero-sum blocks, then settle each directly.
  const size = 1 << rows.length;
  const sums = new Float64Array(size);
  const count = new Uint8Array(size);
  const choice = new Uint16Array(size);
  for (let mask = 1; mask < size; mask++) {
    const bit = mask & -mask;
    sums[mask] = sums[mask ^ bit] + rows[31 - Math.clz32(bit)].amount;
    if (sums[mask] !== 0) continue;
    for (let block = mask; block; block = (block - 1) & mask) {
      if (!(block & bit) || sums[block] !== 0) continue;
      const score = 1 + count[mask ^ block];
      if (score > count[mask]) {
        choice[mask] = block;
        count[mask] = score;
      }
    }
  }
  const plan: Transfer[] = [];
  for (let left = size - 1; left; left ^= choice[left]) {
    const block = choice[left];
    if (!block) throw new Error('Invalid ledger');
    plan.push(...createGreedySettlement(rows.filter((_,i) => block & (1 << i))));
  }
  return plan;
}

function createGreedySettlement(balances: Balance[]): Transfer[] {
  const debtors = balances
    .filter((item) => item.amount < 0)
    .map((item) => ({ ...item, amount: Math.abs(item.amount) }))
    .sort((a, b) => b.amount - a.amount);
  const creditors = balances
    .filter((item) => item.amount > 0)
    .map((item) => ({ ...item }))
    .sort((a, b) => b.amount - a.amount);

  const transfers: Transfer[] = [];
  let debtorIndex = 0;
  let creditorIndex = 0;

  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];
    const amount = Math.min(debtor.amount, creditor.amount);

    if (amount > 0) {
      transfers.push({ fromId: debtor.memberId, toId: creditor.memberId, amount });
      debtor.amount -= amount;
      creditor.amount -= amount;
    }

    if (debtor.amount === 0) debtorIndex += 1;
    if (creditor.amount === 0) creditorIndex += 1;
  }

  return transfers;
}
