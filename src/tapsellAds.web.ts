import type {Slot} from './adPolicy';
import type {NativeAdContent} from './tapsellAds';
export async function preloadExpenseInterstitial() {}
export async function showExpenseInterstitial() { return false; }
export function requestCard(slot: Slot, receive: (ad: NativeAdContent) => void) {
  if (typeof window !== 'undefined' && ['localhost','127.0.0.1'].includes(window.location.hostname)) {
    receive({responseId: 'preview-' + slot, title:'نمونهٔ محلی تپسل',
      description:'پیش‌نمایش جایگاه تبلیغ همسان', callToAction:'مشاهده'});
  }
  return () => {};
}
export function reportNativeAdClick() {}
export function getAdDiagnostics() {
  return {moduleLinked:false, interstitial:{ready:false,requesting:false},nativeAd:{loaded:false,requesting:false}};
}
export function retryAds() {}
