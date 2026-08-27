import { parseAmount } from './parseAmount';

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
});
