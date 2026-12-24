import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import ts from 'typescript';
import * as policy from '../src/adPolicy.ts';
import {safeParams} from '../src/privacy.ts';

const source = readFileSync(new URL('../src/tapsellAds.native.ts',import.meta.url),'utf8');
const js = ts.transpileModule(source,{compilerOptions:{
  target:ts.ScriptTarget.ES2022, module:ts.ModuleKind.CommonJS, esModuleInterop:true,
}}).outputText;
const flush = () => new Promise(resolve => setImmediate(resolve));

// Run the same controller with a fake bridge and in-memory storage.
// No ad service, real campaign clicks, personal data or network traffic.
function harness({storage = new Map(), linked=true, dev=false}={}) {
  const events=[], calls=[], exported={}, timers=new Map();
  const app = {currentState:'active'};
  const db = {getItem:async k=>storage.get(k)??null,setItem:async(k,v)=>storage.set(k,v)};
  const sdk={
    initialize(){calls.push('init')},
    requestNativeAd:async z=>{calls.push(z);return 'test'},
    showNativeAd:(id,ok,fail)=>{sdk.open=ok;sdk.fail=fail},
    nativeAdClicked:id=>calls.push('clicked '+id),
    requestInterstitialAd:async z=>{calls.push(z);return 'movie'},
    showInterstitialAd:(id,opened,closed,failed)=>{calls.push(id);sdk.close=closed;opened()},
  };
  const imports={
    'react-native':{AppState:app,Platform:{OS:'android'},NativeModules:linked?{RNTapsellPlus:{}}:{}},
    'react-native-tapsell-plus':sdk,'@react-native-async-storage/async-storage':db,
    './analytics':{track:(name,p)=>events.push([name,p.placement])},'./adPolicy':policy
  };
  runInNewContext(js,{__DEV__:dev, exports:exported,require:name=>imports[name],
    setTimeout:(f,ms)=>{timers.set(f,ms);return f},clearTimeout:f=>timers.delete(f)});
  const fire=ms=>{const f=[...timers.keys()].find(fn=>timers.get(fn)===ms);assert.ok(f);timers.delete(f);f()};
  return {api:exported,events,calls,sdk,db,app,timers,fire};
}

test('no empty, account, settlement or error placement',()=>{
  for (const screen of ['account','settlement','login','unknown']) assert.equal(policy.slotFor(screen,true,true),null);
  for (const screen of ['groups','home','expenses']) {
    assert.equal(policy.slotFor(screen,true,true),screen);
    assert.equal(policy.slotFor(screen,false,true),null);
    assert.equal(policy.slotFor(screen,true,false),null);
  }
  assert.equal(new Set(Object.values(policy.zones)).size,4);
});
test('75 percent visibility excludes obscured cards',()=>{
  assert.equal(policy.inViewport(425,100,0,500),true);
  assert.equal(policy.inViewport(426,100,0,500),false);
  assert.equal(policy.inViewport(426,100,100,500),true);
  assert.equal(policy.inViewport(426,100,452,500),false);
  assert.equal(policy.inViewport(-1,0,0,0),false);
});
test('the only ad dimension is a closed placement enum',()=>{
  assert.deepEqual(safeParams({placement:'groups',response_id:'private',amount:2500}),{placement:'groups'});
  assert.deepEqual(safeParams({placement:'private'}),{});
});
test('card is routed to its own zone and clicks require the active CTA',async()=>{
  const {api,sdk,calls,events}=harness();
  const cards=[];
  const cancel=api.requestCard('groups',ad=>cards.push(ad));
  await flush();
  assert.deepEqual(calls,['init',policy.zones.groups]);
  api.reportNativeAdClick('test');
  sdk.open({title:'sample',icon_url:'http://not-https.invalid'});
  sdk.open({title:'duplicate'});
  assert.equal(cards.length,1);
  assert.equal(cards[0].iconUrl,undefined);
  api.reportNativeAdClick('stale');
  api.reportNativeAdClick('test');
  api.reportNativeAdClick('test');
  cancel();
  api.reportNativeAdClick('test');
  api.requestCard('groups',()=>assert.fail());
  await flush();
  assert.deepEqual(calls,['init',policy.zones.groups,'clicked test']);
  assert.deepEqual(events,[['ad_requested','groups'],['ad_received','groups'],['ad_cta','groups']]);
});
test('late native responses cannot reach another tab',async()=>{
  const {api,sdk,events,timers}=harness();
  api.requestCard('home',()=>assert.fail());
  await flush();
  const stale=sdk.open;
  const cancel=api.requestCard('expenses',()=>assert.fail());
  await flush();
  stale({title:'stale'});
  cancel();
  sdk.open({title:'late'});
  assert.equal(timers.size,0);
  assert.deepEqual(events,[['ad_requested','home'],['ad_requested','expenses']]);
});
test('missing bridge, background and development issue no requests',async()=>{
  for (const opts of [{linked:false},{dev:true},{}]) {
    const {api,calls,app}=harness(opts);
    if(!Object.keys(opts).length)app.currentState='background';
    api.requestCard('home',()=>assert.fail());
    await api.preloadExpenseInterstitial();
    await flush();
    assert.deepEqual(calls,[]);
  }
});
test('missing response and timeouts back off and stop',async()=>{
  const {api,sdk,fire,timers}=harness();
  sdk.requestNativeAd=async()=>undefined;
  api.requestCard('home',()=>assert.fail());
  await flush();
  assert.equal(sdk.open,undefined);
  sdk.requestNativeAd=()=>new Promise(()=>{});
  fire(5000);fire(12000);
  await flush();
  sdk.requestNativeAd=async()=>'late';
  fire(30000);await flush();
  fire(8000);
  sdk.open({title:'too late'});
  assert.equal(timers.size,0);
  assert.equal(api.getAdDiagnostics().nativeAd.requesting,false);
});
test('daily cap includes app relaunch and invalid clocks',async()=>{
  const storage=new Map();
  const {api,calls,sdk,events}=harness({storage});
  await Promise.all([api.preloadExpenseInterstitial(),api.preloadExpenseInterstitial()]);
  const both=await Promise.all([api.showExpenseInterstitial(()=>true),api.showExpenseInterstitial(()=>true)]);
  assert.deepEqual(both,[true,false]);
  sdk.close();sdk.close();
  assert.deepEqual(calls,['init',policy.zones.video,'movie']);
  assert.equal(events.filter(([e])=>e==='ad_closed').length,1);
  const next=harness({storage});
  await next.api.preloadExpenseInterstitial();
  assert.deepEqual(next.calls,[]);
  for (const v of ['invalid','',String(Date.now()+10000)]) assert.equal(policy.videoAllowed(v,Date.now()),false);
  assert.equal(policy.videoAllowed('123',policy.DAY+123),true);
});
test('storage failure, navigation, and SDK exceptions skip the video',async()=>{
  for(const mode of ['storage','navigation','throw']) {
    const {api,db,sdk,calls}=harness();
    await api.preloadExpenseInterstitial();
    if(mode==='storage')db.setItem=async()=>{throw Error('offline')};
    if(mode==='throw')sdk.showInterstitialAd=()=>{throw Error('offline')};
    let checks=0;
    assert.equal(await api.showExpenseInterstitial(()=>mode!=='navigation'||++checks===1),false);
    assert.ok(!calls.includes('movie'));
  }
});
test('a closing keyboard or pending save cannot immediately discard an eligible opportunity',()=>{
  assert.equal(policy.videoDelay(0,false,true),1800);
  assert.equal(policy.videoDelay(150,false,false),500);
  assert.equal(policy.videoDelay(800,false,false),0);
  assert.equal(policy.videoDelay(1790,false,true),10);
  assert.equal(policy.videoDelay(1800,false,false),null);
  assert.equal(policy.videoDelay(50,true,true),null);
  assert.equal(policy.videoDelay(300,true,false),null);
  assert.equal(policy.videoDelay(-100,false,false),null);
});
