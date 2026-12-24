// One zone per context. Never wake the uncapped video zone in earlier releases.
export const zones = {
  home: '6a83374bb471e817c86ad892',
  groups: '6b2cef529ad10c590cd593ff',
  expenses: '6b2cef632499c92c37ce1c7a',
  video: '6b2cef309ad10c590cd593fe',
} as const;
export type Slot = Exclude<keyof typeof zones, 'video'>;
export const DAY = 86_400_000;
export const CARD_COOLDOWN = 120_000;

export function slotFor(view: string, hasContent: boolean, healthy: boolean): Slot | null {
  if (!healthy || !hasContent) return null;
  return view === 'groups' || view === 'expenses' || view === 'home' ? view : null;
}

// All values are layout points in the ScrollView's content coordinate space.
export function inViewport(top: number, height: number, scroll: number, viewport: number) {
  return top >= 0 && height > 0 && viewport > 0 &&
    Math.min(top + height, scroll + viewport) - Math.max(top, scroll) >= height * 0.75;
}

export function videoAllowed(last: string | null, now: number) {
  if (last === null) return true;
  return /^\d+$/.test(last) && Number.isSafeInteger(Number(last)) && now - Number(last) >= DAY;
}
