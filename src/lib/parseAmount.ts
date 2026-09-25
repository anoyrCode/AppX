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
  const compact = text.trim().replace(/\s/g, ''); // spaces used as grouping

  // "50,000" is comma grouping from a keyboard set to English. Read as id-ID it
  // would be 50 with three decimal places — fifty rupiah, recorded silently —
  // and no one means a thousandth of a rupiah.
  if (/^\d{1,3}(,\d{3})+$/.test(compact)) {
    return Number(compact.replace(/,/g, ''));
  }

  // A dot after a comma ("1,500.50") is English decimal notation. Guessing
  // which separator means what is how amounts end up off by a factor of 100.
  if (/,.*\./.test(compact)) {
    return null;
  }

  const normalised = compact
    .replace(/\./g, '') // thousand separators
    .replace(',', '.'); // decimal separator

  // Digits with an optional decimal part — no signs, no exponents, and not
  // the empty string that Number() would happily read as zero.
  if (!/^\d+(\.\d+)?$/.test(normalised)) {
    return null;
  }

  const amount = Number(normalised);
  return Number.isFinite(amount) ? amount : null;
}

/**
 * An amount as an editable field's starting text, in the notation
 * `parseAmount` reads back to the same number.
 *
 * `String(amount)` is not that: `String(1500.5)` is "1500.5", which parses as
 * 15005 — an edit saved without touching the amount multiplied it by ten.
 */
export function formatAmountInput(amount: number): string {
  const [whole, fraction] = String(amount).split('.');
  if (fraction === undefined) {
    return whole;
  }
  // Exactly three decimals ("12,125") would read as comma grouping, so pad
  // them to four to keep them a fraction.
  return `${whole},${fraction.length === 3 ? `${fraction}0` : fraction}`;
}
