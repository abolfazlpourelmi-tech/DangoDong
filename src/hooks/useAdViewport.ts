import {useEffect, useMemo, useRef, useState} from 'react';
import {AppState, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent} from 'react-native';
import {inViewport, type Slot} from '../adPolicy';
import {requestCard, type NativeAdContent} from '../tapsellAds';
import {track} from '../analytics';

export function useAdViewport(screen: string, slot: Slot | null, blocked: boolean, bottom: number) {
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  const [visibleScreen, setVisible] = useState<string | null>(null);
  const reported = useRef<NativeAdContent | null>(null);
  const [card, setCard] = useState<{key:string; ad:NativeAdContent} | null>(null);
  const box = useMemo(() => ({current:{top:-1, height:0, offset:0, viewport:0, visible:false}}), [screen]);
  const key = screen + ':' + slot;
  const shown = card?.key === key ? card.ad : null;
  const active = foreground && !blocked && visibleScreen === screen;
  const retain = active || Boolean(shown && foreground && !blocked);
  useEffect(() => {
    const sub = AppState.addEventListener('change', next => setForeground(next === 'active'));
    return () => sub.remove();
  }, []);
  function measure() {
    const r = box.current;
    const next = inViewport(r.top, r.height, r.offset, r.viewport - bottom);
    if (r.visible !== next) { r.visible = next; setVisible(next ? screen : null); }
  }
  // The slot is a direct child of the keyed scroll content. Do not set
  // React state on every scroll frame, just when visibility changes.
  const scrollProps = {
    scrollEventThrottle: 64,
    onLayout: (e: LayoutChangeEvent) => {
      box.current.viewport = e.nativeEvent.layout.height;
      measure();
    },
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      box.current.offset = e.nativeEvent.contentOffset.y;
      measure();
    },
  };
  const onSlotLayout = (e: LayoutChangeEvent) => {
    const r = box.current;
    r.top = e.nativeEvent.layout.y;
    r.height = e.nativeEvent.layout.height;
    measure();
  };
  useEffect(() => {
    if (!retain || !slot) return;
    let cancel: (() => void) | undefined;
    const timer = setTimeout(() => {
      if (!box.current.visible || AppState.currentState !== 'active') return;
      cancel = requestCard(slot, ad => setCard({key, ad}));
    }, 850);
    return () => {
      clearTimeout(timer);
      cancel?.();
      setCard(null);
    };
  }, [retain, key, slot, box]);
  useEffect(() => {
    if (!shown || !active || !slot) return;
    const timer = setTimeout(() => {
      if (reported.current !== shown && box.current.visible && AppState.currentState === 'active') {
        reported.current = shown;
        track('ad_visible', {placement:slot});
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [shown, active, slot, box]);
  return {scrollProps, onSlotLayout, ad:retain ? shown : null, foreground};
}
