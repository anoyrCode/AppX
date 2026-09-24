import { clampLockedUntil, FREE_ATTEMPTS, lockoutMsFor, MAX_LOCKOUT_MS } from './lockThrottle';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

describe('lockoutMsFor', () => {
  it('allows the first five wrong PINs without any delay', () => {
    expect(FREE_ATTEMPTS).toBe(5);
    for (let failed = 0; failed < 5; failed++) {
      expect(lockoutMsFor(failed)).toBe(0);
    }
  });

  it.each([
    [5, 30 * SECOND],
    [6, 1 * MINUTE],
    [7, 5 * MINUTE],
    [8, 15 * MINUTE],
    [9, 60 * MINUTE],
  ])('waits the escalating delay after failure %i', (failed, expected) => {
    expect(lockoutMsFor(failed)).toBe(expected);
  });

  it('never exceeds an hour, however many wrong PINs follow', () => {
    expect(MAX_LOCKOUT_MS).toBe(60 * MINUTE);
    expect(lockoutMsFor(10)).toBe(60 * MINUTE);
    expect(lockoutMsFor(500)).toBe(60 * MINUTE);
  });
});

describe('clampLockedUntil', () => {
  const now = 1_000_000;

  it('leaves a lockout inside the longest delay alone', () => {
    expect(clampLockedUntil(now + 30 * SECOND, now)).toBe(now + 30 * SECOND);
    expect(clampLockedUntil(now - 5 * SECOND, now)).toBe(now - 5 * SECOND);
  });

  it('pulls back a lockout that can only come from a clock set backwards', () => {
    // Written when the clock read 10 hours ahead; the clock has since been
    // corrected. Waiting that out would strand the user for hours.
    expect(clampLockedUntil(now + 10 * 60 * MINUTE, now)).toBe(now + MAX_LOCKOUT_MS);
  });
});
