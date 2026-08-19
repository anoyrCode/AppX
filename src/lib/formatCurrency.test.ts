import { formatCurrency } from './formatCurrency';

const NBSP = String.fromCharCode(160);

describe('formatCurrency', () => {
  it('formats a positive amount as Indonesian Rupiah', () => {
    expect(formatCurrency(320000)).toBe(`Rp${NBSP}320.000`);
  });

  it('formats a negative amount with a leading minus sign', () => {
    expect(formatCurrency(-230000)).toBe(`-Rp${NBSP}230.000`);
  });

  it('formats zero', () => {
    expect(formatCurrency(0)).toBe(`Rp${NBSP}0`);
  });
});
