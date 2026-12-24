// Only product-defined enums and bounded counts may cross the SDK boundary.
const choices: Record<string, string[]> = {
  placement: ['groups','home','expenses','video'],
  tab: ['home','account','settlement','expenses'], view: ['stories','story'],
  template: ['restaurant','trip','cooking','shopping','other'],
  split: ['person','family','equal','itemized','custom'],
  category: ['stay','food','transport','shopping','fun','other','unknown'],
  kind: ['guest','registered'], mode: ['guest','invite'], format: ['text','image'],
  sheet: ['expense','story','member','join','edit'], where: ['expense'],
  stage: ['welcome','phone','otp','profile','unreachable','ready'],
  outcome: ['anonymous_ok','anonymous_failed','returning','unreadable','new','verified','saved','abandoned','code_sent','rejected','committed','cancelled'],
  reason: ['network_failed','invalid_invite','permission_denied','dependent_rows','unknown','amount_missing','payer_missing','participants_missing','share_total_mismatch','auth_failed'],
  action: ['sync','expense_delete','story_create','story_finish','payment','expense_save','member_add','member_edit','member_delete','story_delete','join','unknown'],
};
const counts = new Set(['members','transfers','missing_cards','guest_targets','people','household','stories','expenses']);
const flags = new Set(['partial','my_card','card','cards_failed']);
export function safeParams(params: Record<string,unknown> = {}) {
  const out: Record<string,string|number|boolean> = {};
  for (const [k,v] of Object.entries(params)) {
    if (typeof v === 'string' && Object.hasOwn(choices,k) && choices[k].includes(v)) out[k]=v;
    if (typeof v === 'boolean' && flags.has(k)) out[k]=v;
    if (typeof v === 'number' && counts.has(k) && Number.isSafeInteger(v) && v>=0 && v<=10000) out[k]=v;
    if (k==='flow' && typeof v==='string' && /^f[a-z0-9]{12}$/.test(v)) out[k]=v;
  }
  return out;
}
export function failureCode(e:unknown) {
  const message = String((e as {message?:unknown})?.message ?? e);
  if (/network|fetch|offline|timeout/i.test(message)) return 'network_failed';
  if (/invalid invite/i.test(message)) return 'invalid_invite';
  if (/foreign key/i.test(message)) return 'dependent_rows';
  if (/permission|denied|not allowed/i.test(message)) return 'permission_denied';
  return 'unknown';
}
