import { safeParams, failureCode } from './privacy';
import AppMetrica from '@appmetrica/react-native-analytics';

// Public SDK identifier only. Never embed analytics API credentials.
const API_KEY = process.env.EXPO_PUBLIC_APPMETRICA_KEY?.trim() ?? '';

/** Matches AppMetrica's own default: a gap this long starts a new session. */
const SESSION_TIMEOUT_SECONDS = 120;

let started = false;

/**
 * Safe to call repeatedly; only the first call reaches the SDK. Reporting
 * before activation is dropped by the SDK, so every entry point below goes
 * through here rather than trusting a particular call order at startup.
 */
function ensureStarted() {
  if (__DEV__ || !API_KEY || process.env.EXPO_PUBLIC_ANALYTICS_ENABLED !== 'true' || started) return;
  started = true;
  try {
    AppMetrica.activate({
      apiKey: API_KEY,
      sessionTimeout: SESSION_TIMEOUT_SECONDS,
      // Nothing in this app is location-aware and nothing here targets ads, so
      // neither the device's coordinates nor its advertising ID is collected.
      // Both default to on; leaving them on would mean declaring collection we
      // do not need in the store listing and the privacy policy.
      locationTracking: false,
      advIdentifiersTracking: false,
      crashReporting: false,
      logs: false,
    });
  } catch {
    started = false;
    // Do not log event payloads or SDK errors.
  }
}

export function startAnalytics() {
  ensureStarted();
}

/**
 * Analytics is never worth a crash: a failure to report is swallowed, because
 * the alternative is an unhandled rejection inside a button the user pressed.
 */
export function track(event: string, params?: Record<string, string | number | boolean>) {
  ensureStarted();
  if (!started) return;
  try {
    if (params) AppMetrica.reportEvent(event, safeParams(params));
    else AppMetrica.reportEvent(event);
  } catch {
    // Do not log event payloads or SDK errors.
  }
}

export function trackFailure(action: string, error: unknown) {
  track('action_failed', { action, reason: failureCode(error) });
}
