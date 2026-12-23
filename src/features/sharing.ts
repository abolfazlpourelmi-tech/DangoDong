import type {Expense,Member,Transfer} from '../settlement';

export const installUrl = 'https://github.com/abolfazlpourelmi-tech/DangoDong/releases/latest';
export function inviteCodeFromUrl(url:string) {
  return /^dongodong:\/\/join\/([a-z0-9_-]{4,8})$/i.exec(url)?.[1]?.toUpperCase() ?? '';
}
export function summary(name:string,members:Member[],expenses:Expense[],transfers:Transfer[]) {
  const clean=(s:string)=>s.replace(/[\r\n\u202a-\u202e\u2066-\u2069]/g,' ').replace(/[0-9۰-۹٠-٩][ 0-9۰-۹٠-٩-]{8,}/g,'…').trim();
  const who=(id:string)=>clean(members.find(m=>m.id===id)?.name ?? 'عضو');
  const money=(n:number)=>n.toLocaleString('fa-IR')+' تومان';
  const lines=[name ? clean(name) : 'خلاصهٔ هزینه‌ها','جمع هزینه‌ها ‌ '+money(expenses.reduce((a,e)=>a+e.amount,0)),'','سهم هر حساب'];
  for(const m of members) lines.push(who(m.id)+' · '+money(expenses.reduce((sum,e)=>sum+(e.allocations??[]).reduce((a,p)=>a+(p.memberId===m.id?p.amount:0),0),0)));
  lines.push('',transfers.length?'پرداخت‌های باقی‌مانده':'حساب همه صاف است');
  for(const t of transfers) lines.push(who(t.fromId)+' به '+who(t.toId)+' · '+money(t.amount));
  return [...lines,'','دنگودونگ · تقسیم هزینه',installUrl].join('\n');
}
