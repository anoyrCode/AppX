/** Wrong PINs in a row that carry no delay; the next one starts the waiting. */
export const FREE_ATTEMPTS = 5;

const MINUTE = 60_000;
const DELAYS_MS = [30_000, 1 * MINUTE, 5 * MINUTE, 15 * MINUTE, 60 * MINUTE];

export const MAX_LOCKOUT_MS = DELAYS_MS[DELAYS_MS.length - 1];

/** How long to refuse attempts after `failed` wrong PINs in a row. */
export function lockoutMsFor(failed: number): number {
  if (failed < FREE_ATTEMPTS) {
    return 0;
  }
  return DELAYS_MS[Math.min(failed - FREE_ATTEMPTS, DELAYS_MS.length - 1)];
}

/**
 * A stored lockout further ahead than the longest delay can only have been
 * written while the clock read too far in the future, so it is pulled back.
 */
export function clampLockedUntil(lockedUntil: number, now: number): number {
  return Math.min(lockedUntil, now + MAX_LOCKOUT_MS);
}
