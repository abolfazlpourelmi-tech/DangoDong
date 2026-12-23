import {useRef,useState} from 'react';
import {View,Text,Modal,Pressable,ScrollView,Platform,Share} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import {F,usePalette,space,radius,type} from '../theme/tokens';
import {track} from '../analytics';
import {installUrl} from '../features/sharing';

export function ShareSummary({makeText,onClose}:{makeText:(named:boolean)=>string;onClose:()=>void}) {
  const C=usePalette();
  const ref=useRef<View>(null);
  const [named,setNamed]=useState(false);
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState('');
  const text=makeText(named);
  async function send(image:boolean) {
    if(busy)return;
    setBusy(true);
    try {
      if(image && Platform.OS!=='web'){
        const {captureRef,releaseCapture}=await import('react-native-view-shot');
        const sharing=await import('expo-sharing');
        if(!await sharing.isAvailableAsync() || !ref.current)throw Error();
        const file=await captureRef(ref.current,{format:'png',result:'tmpfile'});
        try{await sharing.shareAsync(file,{mimeType:'image/png',dialogTitle:'اشتراک خلاصهٔ حساب'});}
        finally{releaseCapture(file)}
      }else if(Platform.OS==='web'){
        await Clipboard.setStringAsync(text);setStatus('متن کپی شد');return;
      }else{
        const result=await Share.share({message:text});
        if(result.action===Share.dismissedAction)return;
      }
      track('settlement_shared',{format:image?'image':'text'});
    }catch{setStatus('اشتراک انجام نشد. دوباره تلاش کن.');}
    finally{setBusy(false)}
  }
  const action=(label:string,fn:()=>void)=> <Pressable accessibilityRole="button" disabled={busy} onPress={fn} style={{padding:12,minHeight:48,backgroundColor:C.purplePale,borderRadius:radius.control,justifyContent:'center',flexGrow:1}}>
    <Text style={{color:C.purpleDark,textAlign:'center',fontFamily:F.bold}}>{label}</Text></Pressable>;
  return <Modal transparent onRequestClose={onClose}><View style={{flex:1,padding:space.lg,backgroundColor:'#100A27AA',justifyContent:'center'}}>
    <View style={{borderRadius:radius.card,backgroundColor:C.canvas,padding:space.lg,maxHeight:'90%',gap:space.md}} accessibilityViewIsModal>
      <Text style={{fontFamily:F.bold,fontSize:type.title,color:C.ink,textAlign:'right'}}>پیش‌نمایش اشتراک</Text>
      <Text style={{fontFamily:F.medium,color:C.muted,textAlign:'right'}}>اسم افراد و سهم‌ها برای گیرنده قابل دیدن است. قبل از ارسال بررسی کن.</Text>
      <ScrollView style={{flexShrink:1}}><View collapsable={false} ref={ref} style={{padding:18,backgroundColor:'#FFFFFF',borderRadius:16,borderTopWidth:6,borderColor:'#5841CE'}}>
        {text.split('\n').map((line,i)=><Text key={i} style={{writingDirection:line===installUrl?'ltr':'rtl',textAlign:line===installUrl?'left':'right',fontFamily:i<2?F.extra:F.medium,color:i<2?'#4830B0':'#211D39',fontSize:i===0?19:line===installUrl?11:14,lineHeight:line?26:10}}>{line||' '}</Text>)}
      </View></ScrollView>
      <Pressable accessibilityRole="checkbox" accessibilityState={{checked:named}} style={{justifyContent:'center',minHeight:48}} onPress={()=>setNamed(!named)}><Text style={{fontFamily:F.bold,textAlign:'right',color:C.ink}}>{named?'☑':'☐'} نمایش نام گروه</Text></Pressable>
      {!!status && <Text accessibilityLiveRegion="polite" style={{color:C.ink,textAlign:'right'}}>{status}</Text>}
      <View style={{flexDirection:'row-reverse',flexWrap:'wrap',gap:8}}>
        {action(Platform.OS==='web'?'کپی متن':'ارسال متن',()=>void send(false))}
        {Platform.OS!=='web' && action('ارسال تصویر',()=>void send(true))}
        {action('بستن',onClose)}
      </View>
    </View>
  </View></Modal>
}
