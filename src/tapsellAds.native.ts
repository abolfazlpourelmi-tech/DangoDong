import {AppState, NativeModules, Platform} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import TapsellPlus from 'react-native-tapsell-plus';
import {track} from './analytics';
import {CARD_COOLDOWN, videoAllowed, zones, type Slot} from './adPolicy';
import type {AdDiagnostics, NativeAdContent} from './tapsellAds';

const APP_KEY = 'dqihompffbhoojnktithkstseikdnislmqntlhibcqflgggoijpkanodelbjnfejtbfhqi';
const LAST_VIDEO = '@dong/tapsell/video-v1';
const linked = () => Platform.OS === 'android' && Boolean(NativeModules.RNTapsellPlus);
const active = () => AppState.currentState === 'active';
const stats: AdDiagnostics = {
  moduleLinked: linked(),
  interstitial: {ready:false, requesting:false},
  nativeAd: {loaded:false, requesting:false},
};
export function getAdDiagnostics(): AdDiagnostics {
  return {...stats, interstitial:{...stats.interstitial}, nativeAd:{...stats.nativeAd}};
}
let initialized = false;
function initialize() {
  if (!linked() || __DEV__) return false;
  if (!initialized) {
    TapsellPlus.initialize(APP_KEY);
    initialized = true;
  }
  return true;
}

async function timed<T>(task: Promise<T>) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([task, new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('timeout')), 12000);
    })]);
  } finally { clearTimeout(timer); }
}
const validId = (id: string) => typeof id === 'string' && id.trim().length > 0;
const recentlyShown: Partial<Record<Slot, number>> = {};
let stopCard: (() => void) | undefined;
let current: {id: string; slot: Slot; clicked: boolean} | undefined;
let videoShowing = false;

// Only called when the slot is visible. An obsolete promise or callback must
// never show a creative on a different screen, or report a stale click.
export function requestCard(slot: Slot, receive: (ad: NativeAdContent) => void) {
  stopCard?.();
  let disposed = false;
  let attempt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const state = stats.nativeAd;
  const eligible = () => !disposed && active() && !videoShowing;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    clearTimeout(timer);
    state.loaded = state.requesting = false;
    current = undefined;
    stopCard = undefined;
  };
  stopCard = dispose;
  async function load() {
    if (!eligible()) return;
    const generation = ++attempt;
    let finished = false;
    const live = () => eligible() && !finished && generation === attempt;
    const fail = () => {
      if (disposed || finished || generation !== attempt) return;
      finished = true;
      clearTimeout(timer);
      state.requesting = false;
      state.lastError = 'کارت دریافت نشد';
      track('ad_failed', {placement:slot});
      if (eligible() && attempt < 3) timer = setTimeout(load, attempt === 1 ? 5000 : 30000);
    };
    try {
      if (!initialize()) return;
      state.requesting = true;
      track('ad_requested', {placement:slot});
      const id = await timed(TapsellPlus.requestNativeAd(zones[slot]));
      if (!live()) return;
      if (!validId(id)) return fail();
      timer = setTimeout(fail, 8000);
      TapsellPlus.showNativeAd(id, event => {
        if (!live()) return;
        if (typeof event?.title !== 'string' || !event.title.trim() || (event.response_id && event.response_id !== id)) return fail();
        clearTimeout(timer);
        finished = true;
        state.requesting = false;
        state.loaded = true;
        state.lastError = undefined;
        recentlyShown[slot] = Date.now();
        current = {id, slot, clicked:false};
        receive({responseId:id, title:event.title.trim(), description:typeof event.description === 'string' ? event.description : undefined,
          callToAction:(typeof event.call_to_action_text === 'string' && event.call_to_action_text.trim()) || 'مشاهده',
          iconUrl:typeof event.icon_url === 'string' && event.icon_url.startsWith('https://') ? event.icon_url : undefined});
        track('ad_received', {placement:slot});
      }, fail);
    } catch { fail(); }
  }
  if (Date.now() - (recentlyShown[slot] ?? 0) >= CARD_COOLDOWN) void load();
  return dispose;
}

export function reportNativeAdClick(responseId: string) {
  const ad = current;
  if (!active() || videoShowing || !ad || ad.id !== responseId || ad.clicked) return;
  ad.clicked = true;
  try {
    TapsellPlus.nativeAdClicked(responseId);
    track('ad_cta', {placement:ad.slot});
  } catch { stats.nativeAd.lastError = 'باز کردن تبلیغ ناموفق بود'; }
}

let video: {id: string; at: number} | undefined;
const status = stats.interstitial;
const fresh = () => video && Date.now() - video.at < 10 * 60000;
let lastAttempt = 0;
export async function preloadExpenseInterstitial() {
  if (!active() || videoShowing || status.requesting || fresh() || Date.now()-lastAttempt < 60000) return;
  status.requesting = true;
  status.ready = false;
  lastAttempt = Date.now();
  video = undefined;
  try {
    if (!videoAllowed(await timed(AsyncStorage.getItem(LAST_VIDEO)), Date.now()) || !active() || !initialize()) return;
    track('ad_requested', {placement:'video'});
    const id = await timed(TapsellPlus.requestInterstitialAd(zones.video));
    if (!validId(id)) throw new Error('missing response');
    video = {id, at:Date.now()};
    status.ready = true;
    status.lastError = undefined;
    track('ad_received', {placement:'video'});
  } catch {
    status.lastError = 'ویدئو آماده نشد';
    track('ad_failed', {placement:'video'});
  } finally { status.requesting = false; }
}

export async function showExpenseInterstitial(stillEligible: () => boolean) {
  if (videoShowing || !active() || !video || !fresh() || !stillEligible()) return false;
  const {id} = video;
  video = undefined;
  status.ready = false;
  videoShowing = true;
  let closed = false;
  let opened = false;
  const close = (failed: boolean) => {
    if (closed) return;
    closed = true;
    videoShowing = false;
    if (failed) status.lastError = 'نمایش ویدئو ناموفق بود';
    track(failed ? 'ad_failed' : 'ad_closed', {placement:'video'});
  };
  try {
    // Reserve before display. If storage is unavailable or navigation wins,
    // skip the opportunity rather than interrupt a later task.
    await timed(AsyncStorage.setItem(LAST_VIDEO, String(Date.now())));
    if (!active() || !stillEligible()) { videoShowing = false; return false; }
    TapsellPlus.showInterstitialAd(id, () => {
      if (opened || closed) return;
      opened = true;
      track('ad_opened', {placement:'video'});
    }, () => close(false), () => close(true));
    return true;
  } catch { close(true); return false; }
}
export function retryAds() {
  // The account diagnostics must never create a native impression.
  lastAttempt = 0;
  void preloadExpenseInterstitial();
}
