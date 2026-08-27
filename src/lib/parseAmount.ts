/**
 * Reads a money amount the way an Indonesian user actually types it.
 *
 * `Number()` alone is unsafe here: the app renders money as "Rp 50.000", so a
 * user typing back what they see would get `Number('50.000') === 50` — fifty
 * rupiah instead of fifty thousand, silently, since that still passes a
 * "greater than zero" check. `Number('')` is likewise `0`, not `NaN`.
 *
 * Follows id-ID convention: dot groups thousands, comma separates decimals.
 *
 * @returns the amount, or null when the text is not a valid one.
 */
export function parseAmount(text: string): number | null {
  const normalised = text
    .trim()
    .replace(/[.\s]/g, '') // thousand separators (and spaces used as grouping)
    .replace(',', '.'); // decimal separator

  // Digits with an optional decimal part — no signs, no exponents, and not
  // the empty string that Number() would happily read as zero.
  if (!/^\d+(\.\d+)?$/.test(normalised)) {
    return null;
  }

  const amount = Number(normalised);
  return Number.isFinite(amount) ? amount : null;
}
