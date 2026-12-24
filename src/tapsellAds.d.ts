import type {Slot} from './adPolicy';
export type NativeAdContent = {
  responseId: string;
  title: string;
  description?: string;
  callToAction?: string;
  iconUrl?: string;
};
export type AdDiagnostics = {
  moduleLinked: boolean;
  interstitial: {ready: boolean; requesting: boolean; lastError?: string};
  nativeAd: {loaded: boolean; requesting: boolean; lastError?: string};
};
export function preloadExpenseInterstitial(): Promise<void>;
export function showExpenseInterstitial(stillEligible: () => boolean): Promise<boolean>;
export function requestCard(slot: Slot, receive: (ad: NativeAdContent) => void): () => void;
export function reportNativeAdClick(responseId: string): void;
export function getAdDiagnostics(): AdDiagnostics;
export function retryAds(): void;
