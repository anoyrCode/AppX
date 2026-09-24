/**
 * How long a trip away stays announced. Launching an outside activity puts the
 * app in the background almost immediately, so this only has to cover that gap.
 */
export const SUPPRESSION_WINDOW_MS = 10_000;

let suppressedUntil = 0;

/**
 * Says the app is about to hand the screen to something it launched itself —
 * the share sheet, the document picker, a permission dialog — so that coming
 * back from it must not count as leaving the app.
 *
 * Without this, returning from those would raise the PIN screen in the middle
 * of the flow, and could hide the import confirmation behind it.
 */
export function suppressNextRelock(now: number = Date.now()): void {
  suppressedUntil = now + SUPPRESSION_WINDOW_MS;
}

/**
 * Called when the app goes to the background. True once if the departure was
 * announced; the announcement is used up either way.
 */
export function consumeRelockSuppression(now: number = Date.now()): boolean {
  const active = suppressedUntil > now;
  suppressedUntil = 0;
  return active;
}
