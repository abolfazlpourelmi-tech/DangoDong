import {useState,useEffect} from 'react';
import {AccessibilityInfo} from 'react-native';
export function useReducedMotion() {
  const [reduced,set]=useState(true);
  useEffect(()=>{
    let alive=true;
    AccessibilityInfo.isReduceMotionEnabled().then(v=>{if(alive)set(v)}).catch(()=>{});
    const sub=AccessibilityInfo.addEventListener('reduceMotionChanged',set);
    return ()=>{alive=false;sub.remove()};
  },[]);
  return reduced;
}
