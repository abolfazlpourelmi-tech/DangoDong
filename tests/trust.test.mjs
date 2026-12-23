import test from 'node:test';
import assert from 'node:assert/strict';
import {createSettlement, applySettlementPayments, restorePeople, ledgerComplete} from '../src/settlement.ts';
import {safeParams, failureCode} from '../src/privacy.ts';

const row = (amount,i) => ({amount,memberId:String(i)});
function check(nums) {
  const b=nums.map(row), plan=createSettlement(b);
  assert.ok(plan.every(t=>t.amount>0 && nums[t.fromId]<0 && nums[t.toId]>0));
  assert.ok(applySettlementPayments(b,plan).every(o=>o.amount===0));
  assert.deepEqual(createSettlement([...b].reverse()),plan);
  return plan.length;
}
test('direct optimal payments, no intermediary or overpayment',()=>{
  assert.equal(check([300000,200000,-200000,-200000,-100000]),3);
  assert.equal(check([8,7,5,-10,-8,-2]),4);
});
test('1000 deterministic balanced ledgers, 2 to 30 accounts',()=>{
  let seed=1272;
  for(let n=0;n<1000;n++){
    const a=Array.from({length:1+n%29},()=>((seed=seed*16807%2147483647)%101)-50);
    check([...a,-a.reduce((x,y)=>x+y,0)]);
  }
});
test('shares survive rename, reorder and different item prices',()=>{
 const users=['a','b'].map(id=>({id,memberId:'house'}));
 const saved=users.map((u,i)=>({...u,amount:i?80000:20000,item:i?'غذا':'چای'}));
 assert.deepEqual(restorePeople(saved,users.reverse()).shares,{a:'20000',b:'80000'});
 assert.equal(restorePeople(saved,[users[0]]),null);
});
test('incomplete realtime snapshots are not settled',()=>{
 const e={payerId:'a',amount:3,allocations:[{memberId:'b',amount:2}]};
 assert.equal(ledgerComplete([{id:'a'},{id:'b'}],[e],[]),false);
 assert.equal(ledgerComplete([{id:'a'}],[],[{fromId:'a',toId:'b',amount:1}]),false);
});
test('analytics rejects arbitrary strings, amounts and raw failures',()=>{
 const leak='جمع سهم‌ها ۲۵٬۰۰۰ تومان است';
 assert.deepEqual(safeParams({reason:leak,name:'test',title:leak,amount:42,card:'1234',phone:1,category:'x',members:3,split:'equal',action:'SELECT',stage:'secret'}),{members:3,split:'equal'});
 assert.equal(failureCode({message:'foreign key constraint private'}),'dependent_rows');
 assert.deepEqual(safeParams({reason:'share_total_mismatch'}),{reason:'share_total_mismatch'});
});

import {summary, inviteCodeFromUrl, installUrl} from '../src/features/sharing.ts';
test('invite parser accepts only the intended route and input length', () => {
  assert.equal(inviteCodeFromUrl('dongodong://join/abcD12EF'), 'ABCD12EF');
  for (const bad of ['https://join/12345678','dongodong://join/123456789','dongodong://join/x?code=a','dongodong://join/abcd/extra','dongodong://other/abcd']) {
    assert.equal(inviteCodeFromUrl(bad), '');
  }
});
test('summary includes shares and transfers without invoice, bank or contact details', () => {
  const members=[{id:'a',name:'سارا ۱۲۳۴-۵۶۷۸-۹۰۱۲-۳۴۵۶',cardNumber:'hidden-card'},{id:'b',name:'علی\n۰۹۱۲۱۲۳۴۵۶۷'}];
  const text=summary('',members,[{amount:300,title:'private',allocations:[{memberId:'a',amount:150},{memberId:'b',amount:150}]}],[{fromId:'b',toId:'a',amount:150}]);
  assert.match(text,/۳۰۰ تومان/);
  assert.equal(text.match(/۱۵۰ تومان/g).length,3);
  assert.doesNotMatch(text,/hidden-card|private|۰۹۱۲|۱۲۳۴/);
  assert.ok(text.endsWith(installUrl));
});

import {light, dark} from '../src/theme/palette.ts';
function luminance(hex) {
  const values = hex.slice(1).match(/../g).map(h => parseInt(h, 16) / 255)
    .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
}
test('key text pairs have at least 4.5:1 contrast in light and dark', () => {
  for (const c of [light, dark]) {
    const pairs = [[c.ink,c.canvas], [c.muted,c.paper], [c.faint,c.paper], [c.purpleDark,c.purplePale],
      [c.debtInk,c.debtPale], [c.mintDark,c.mintPale], [c.coralInk,c.coralPale],
      ...[c.solid,c.purple,c.coralAction,c.dangerAction].map(bg => ['#FFFFFF',bg])];
    for (const [fg,bg] of pairs) {
      const [a,b] = [luminance(fg),luminance(bg)].sort((x,y) => x-y);
      assert.ok((b+0.05)/(a+0.05) >= 4.5, fg + ' on ' + bg);
    }
  }
});
