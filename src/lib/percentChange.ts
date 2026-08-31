/** Beyond this magnitude the exact figure stops being informative. */
const CAP = 999;

/**
 * Percentage change from `previous` to `current`, e.g. -33 for a drop from
 * 150000 to 100000.
 *
 * Returns null when `previous` is exactly zero — there is no baseline to
 * compare against, and showing "+100%" or similar would be misleading.
 *
 * Clamped to ±999: a small-but-nonzero previous value (a leftover 5rb from
 * last month, say, followed by a real 3jt salary this month) computes to a
 * literal 60000%. That is arithmetically correct and tells the reader
 * nothing beyond "a lot" — worse, at that length it breaks a single-line
 * stat tile's layout. The magnitude past the cap is never worth the extra
 * digits.
 */
export function calculatePercentChange(previous: number, current: number): number | null {
  if (previous === 0) {
    return null;
  }
  const percent = Math.round(((current - previous) / Math.abs(previous)) * 100);
  return Math.max(-CAP, Math.min(CAP, percent));
}
