import { calculatePercentChange } from './percentChange';

describe('calculatePercentChange', () => {
  it('computes a normal increase', () => {
    expect(calculatePercentChange(100000, 150000)).toBe(50);
  });

  it('computes a normal decrease', () => {
    expect(calculatePercentChange(150000, 100000)).toBe(-33);
  });

  it('returns null when there is no baseline to compare against', () => {
    expect(calculatePercentChange(0, 500000)).toBeNull();
  });

  it('handles a negative baseline (a wallet that started the period in debt)', () => {
    // Owed 100k, now owes 50k less — an improvement, so this reads as a
    // positive change even though both figures are negative-adjacent.
    expect(calculatePercentChange(-100000, -50000)).toBe(50);
  });

  it('caps an increase against a small-but-nonzero baseline instead of showing an absurd number', () => {
    // A tiny 5rb leftover from last month followed by a real 3jt salary this
    // month computes to a literal 60000% — technically correct, meaningless
    // to read, and long enough to break a tight stat tile's single line.
    const raw = ((3000000 - 5000) / 5000) * 100; // 59900, well past any sane ceiling
    expect(raw).toBeGreaterThan(999);

    expect(calculatePercentChange(5000, 3000000)).toBe(999);
  });

  it('caps a decrease the same way, on the negative side', () => {
    expect(calculatePercentChange(-5000, -3000000)).toBe(-999);
  });
});
