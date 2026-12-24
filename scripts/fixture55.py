"""CI-only. Use the official Tapsell React Native sample IDs, no backend credentials.
https://github.com/tapsellorg/TapsellPlusSDK-ReactNativeSample/blob/master/app/Constants.js
"""
from pathlib import Path
import re
def edit(path, old, new):
 p=Path(path)
 s=p.read_text()
 assert s.count(old)==1,old
 p.write_text(s.replace(old,new))
app='App.tsx'
bridge='src/tapsellAds.native.ts'
p=Path('src/adPolicy.ts')
s,n=re.subn(r"(home|groups|expenses|video): '[0-9a-f]{24}'",lambda m:m[1]+": '"+('5cfaa942e8d17f0001ffb292' if m[1]=='video' else '5cfaa9deaede570001d5553a')+"'",p.read_text())
assert n==4
p.write_text(s)
p=Path(bridge)
s,n=re.subn("const APP_KEY = '[a-z]+';", "const APP_KEY = 'alsoatsrtrotpqacegkehkaiieckldhrgsbspqtgqnbrrfccrtbdomgjtahflchkqtqosa';",p.read_text())
assert n==1
p.write_text(s)
edit(bridge,"if (!linked() || __DEV__) return false;", """console.warn('CHECK55 bridge '+String(linked())+' dev '+String(__DEV__));
  if (!linked() || __DEV__) return false;""")
edit(bridge,"const fail = () => {","""const fail = (err?:any) => {
      console.warn('CHECK55 native-error '+String(err?.error_message || err?.message || 'empty or timed out').replace(/https?:\\/\\/\\S+/g,'host').slice(0,100));""")
edit(bridge,"} catch { fail(); }", "} catch (e) { fail(e); }")
edit(bridge,"} catch {\n    status.lastError", """} catch (e:any) {
    console.warn('CHECK55 video-error '+String(e?.message || 'unknown').replace(/https?:\\/\\/\\S+/g,'host').slice(0,100));
    status.lastError""")
edit('src/analytics.native.ts',"  ensureStarted();\n  if (!started) return;", """  console.warn('CHECK55 '+event+' '+String(params?.placement || '-'));
  ensureStarted();
  if (!started) return;""")
edit(app,"      <AuthGate>","      <>")
edit(app,"      </AuthGate>","      </>")
edit('src/storyRepository.ts','export async function loadOnlineStories(): Promise<OnlineStory[]> {',"""
const demo:OnlineStory = { id:'fixture', name:'آزمون دنگودونگ', template:'restaurant',ownerId:'owner',inviteCode:'DEMOTEST',status:'active',
members:[{id:'one',name:'من',color:'#6652D9',userId:'owner',isMe:true,shareUnits:1,personIds:['a']},
{id:'two',name:'همراه',color:'#4FC7A4',shareUnits:1,personIds:['b']}],
expenses:[{id:'seed',amount:1000,category:'food',title:'نمونه',createdAt:'امروز',payerId:'one',createdById:'owner',allocations:[{memberId:'one',amount:500},{memberId:'two',amount:500}]}],payments:[]};
export async function loadOnlineStories(): Promise<OnlineStory[]> {
  return [demo];
}
async function unusedLoad(): Promise<OnlineStory[]> {""")
edit('src/storyRepository.ts','export async function saveOnlineExpense(storyId: string, expense: Expense, nonce: string, previous?: Expense | null) {',"""
export async function saveOnlineExpense(storyId: string, expense: Expense, nonce: string, previous?: Expense | null) {
  demo.expenses=[{...expense,id:'added',createdById:'owner'},...demo.expenses];
  return 'added';
}
async function unusedSave(storyId: string, expense: Expense, nonce: string, previous?: Expense | null) {""")
edit(app,'  if (!fontsLoaded) {',"""
  const qaStart = useRef(false);
  const qaSave = useRef(false);
  const qaAction = useRef(()=>{});
  qaAction.current=()=>{console.warn('CHECK55 submit '+String(isExpenseValid));void addExpense()};
  useEffect(()=>{
    if (!fontsLoaded || !storyId || !storiesHome || qaStart.current) return;
    qaStart.current=true;
    console.warn('CHECK55 scene groups');
    setTimeout(()=>{console.warn('CHECK55 scene home');setStoriesHome(false);setTab('home')},23000);
    setTimeout(()=>{console.warn('CHECK55 scene expenses');setTab('expenses')},45000);
    setTimeout(()=>{console.warn('CHECK55 scene settlement');setTab('settlement')},67000);
    setTimeout(()=>{console.warn('CHECK55 scene entry');setTab('home')},73000);
  },[fontsLoaded,storyId,storiesHome]);
  const qaEntry = useRef(false);
  useEffect(()=>{
    if (!storiesHome && tab==='expenses') qaEntry.current=true;
    if (qaEntry.current && tab==='home' && !storiesHome && !qaSave.current) {
      qaSave.current=true;
      openExpenseModal();setAmount('2000');
      setTimeout(()=>qaAction.current(),18000);
    }
  },[storiesHome,tab]);
  if (!fontsLoaded) {""")
edit('src/hooks/useAdViewport.ts','    if (r.visible !== next)',"""    if(r.top>=0)console.warn('CHECK55 bounds '+[r.top,r.height,r.offset,r.viewport-bottom,next].join(' '));
    if (r.visible !== next)""")
edit(app,"      if (canOfferVideo && refreshed?.id", """      console.warn('CHECK55 after-save '+[canOfferVideo,refreshed?.id===storyId,AppState.currentState,Keyboard.isVisible()].join(' '));
      if (canOfferVideo && refreshed?.id""")
edit(app,"    if (delay === null) {","""    console.warn('CHECK55 gate '+[interrupted,settling,modalOpen,adView.foreground,delay].join(' '));
    if (delay === null) {""")
edit(app,"      if (settling || Keyboard.isVisible())", """      console.warn('CHECK55 launch '+[settling,Keyboard.isVisible(),elapsed()].join(' '));
      if (settling || Keyboard.isVisible())""")
edit(bridge,"  if (videoShowing || !active() || !video", """  console.warn('CHECK55 SDK-show '+[videoShowing,active(),!!video,fresh(),stillEligible()].join(' '));
  if (videoShowing || !active() || !video""")
edit(bridge,"    TapsellPlus.showInterstitialAd(id,", """    console.warn('CHECK55 show-start');
    TapsellPlus.showInterstitialAd(id,""")
edit(bridge,"}, () => close(false), () => close(true));", """}, () => close(false), e => {console.warn('CHECK55 show-error '+String(e?.error_message||'unknown').slice(0,70));close(true)});""")
edit('scripts/harden-release-manifest.py','</network-security-config>', '''    <domain-config cleartextTrafficPermitted="true">
        <domain includeSubdomains="false">127.0.0.1</domain>
        <domain includeSubdomains="false">localhost</domain>
    </domain-config>
</network-security-config>''')
