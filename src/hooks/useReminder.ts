import {useEffect,useState} from 'react';
import {Platform} from 'react-native';

export function useReminder(storyId:string,settled:boolean,notify:(message:string)=>void){
  const [scheduled,setScheduled]=useState(false);
  const id='settle-'+storyId;
  useEffect(()=>{
    let active=true;
    if(!storyId || Platform.OS==='web')return;
    setScheduled(false);
    void import('expo-notifications').then(async api=>{
      const exists=(await api.getAllScheduledNotificationsAsync()).some(row=>row.identifier===id);
      if(!active)return;
      if(exists && settled) await api.cancelScheduledNotificationAsync(id);
      if(active)setScheduled(exists && !settled);
    }).catch(()=>{});
    return ()=>{active=false};
  },[id,settled]);
  async function toggle(){
    try{
      const api=await import('expo-notifications');
      if(scheduled){
        await api.cancelScheduledNotificationAsync(id);
        setScheduled(false); notify('یادآوری لغو شد');return;
      }
      if(Platform.OS==='android')await api.setNotificationChannelAsync('reminders',{name:'یادآوری تسویه',importance:api.AndroidImportance.DEFAULT});
      if(!(await api.requestPermissionsAsync()).granted){notify('اجازهٔ اعلان داده نشد');return;}
      await api.scheduleNotificationAsync({identifier:id,content:{title:'دنگودونگ',body:'وقت مرور حساب‌های مشترکه.'},
        trigger:{type:api.SchedulableTriggerInputTypes.TIME_INTERVAL,seconds:86400,repeats:false,channelId:'reminders'}});
      setScheduled(true);notify('یادآوری برای فردا تنظیم شد');
    }catch{notify('یادآوری تنظیم نشد. تنظیمات اعلان رو بررسی کن.');}
  }
  return {scheduled,toggle};
}
