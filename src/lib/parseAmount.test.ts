import { formatAmountInput, parseAmount } from './parseAmount';

describe('parseAmount', () => {
  it('reads a plain digit string', () => {
    expect(parseAmount('50000')).toBe(50000);
  });

  it('treats dots as thousand separators, the way the app displays money', () => {
    // formatCurrency renders 50000 as "Rp 50.000", so a user typing back what
    // they see must not end up recording fifty rupiah.
    expect(parseAmount('50.000')).toBe(50000);
    expect(parseAmount('1.000.000')).toBe(1000000);
  });

  it('treats a comma as the decimal separator', () => {
    expect(parseAmount('50,5')).toBe(50.5);
    expect(parseAmount('1.250,75')).toBe(1250.75);
  });

  it('ignores surrounding whitespace and spaces used as grouping', () => {
    expect(parseAmount('  50000  ')).toBe(50000);
    expect(parseAmount('50 000')).toBe(50000);
  });

  it('rejects empty or blank input rather than reading it as zero', () => {
    // Number('') is 0, which would silently pass a "greater than zero" check
    // only after the caller compares it — but a blank field is not an amount.
    expect(parseAmount('')).toBeNull();
    expect(parseAmount('   ')).toBeNull();
  });

  it('rejects input that is not a number', () => {
    expect(parseAmount('abc')).toBeNull();
    expect(parseAmount('50rb')).toBeNull();
    expect(parseAmount('.')).toBeNull();
    expect(parseAmount(',')).toBeNull();
  });

  it('rejects exponent and sign notation, which no one types into a money field', () => {
    expect(parseAmount('1e5')).toBeNull();
    expect(parseAmount('-5000')).toBeNull();
    expect(parseAmount('+5000')).toBeNull();
  });

  it('reads comma thousand grouping as thousands, not as a decimal', () => {
    // A keyboard set to English offers the comma for grouping. For rupiah,
    // "50,000" means fifty thousand; reading it as 50,000 with three decimal
    // places recorded fifty rupiah without a word.
    expect(parseAmount('50,000')).toBe(50000);
    expect(parseAmount('1,000,000')).toBe(1000000);
  });

  it('rejects a dot after a comma rather than guessing which is which', () => {
    expect(parseAmount('1,500.50')).toBeNull();
  });
});

describe('formatAmountInput', () => {
  it('leaves whole amounts as plain digits', () => {
    expect(formatAmountInput(350000)).toBe('350000');
  });

  it('writes a fraction with a comma, the way parseAmount reads it', () => {
    expect(formatAmountInput(1500.5)).toBe('1500,5');
  });

  it('survives a round trip through parseAmount unchanged', () => {
    // Edit screens pre-fill their field with this. String(1500.5) gives
    // "1500.5", which parseAmount reads as 15005 — saving an edit without
    // touching the amount multiplied it by ten.
    for (const amount of [350000, 1500.5, 0.25, 1250.75, 12.125]) {
      expect(parseAmount(formatAmountInput(amount))).toBe(amount);
    }
  });
});
