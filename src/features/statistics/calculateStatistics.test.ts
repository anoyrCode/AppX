import { calculateStatistics } from './calculateStatistics';
import type { Transaction } from '../transaction/transactionRepository';

function transaction(overrides: Partial<Transaction>): Transaction {
  return {
    id: 't1',
    walletId: 'w1',
    categoryId: 'c1',
    type: 'expense',
    amount: 0,
    note: null,
    occurredAt: new Date(2026, 4, 1),
    createdAt: new Date(2026, 4, 1),
    ...overrides,
  };
}

describe('calculateStatistics', () => {
  describe('month period', () => {
    it('labels the period with the Indonesian month name', () => {
      const result = calculateStatistics([], 'month', new Date(2026, 4, 15));
      expect(result.periodLabel).toBe('Mei 2026');
    });

    it('buckets a 31-day month into five weekly chunks', () => {
      const result = calculateStatistics([], 'month', new Date(2026, 4, 15));
      expect(result.buckets).toHaveLength(5);
      expect(result.buckets.map((bucket) => bucket.label)).toEqual(['W1', 'W2', 'W3', 'W4', 'W5']);
    });

    it('sums expense into the correct week bucket', () => {
      const result = calculateStatistics(
        [
          transaction({ amount: 10000, occurredAt: new Date(2026, 4, 1) }), // W1
          transaction({ amount: 20000, occurredAt: new Date(2026, 4, 9) }), // W2
          transaction({ amount: 5000, occurredAt: new Date(2026, 4, 31) }), // W5
        ],
        'month',
        new Date(2026, 4, 15)
      );

      expect(result.buckets[0].expense).toBe(10000);
      expect(result.buckets[1].expense).toBe(20000);
      expect(result.buckets[4].expense).toBe(5000);
      expect(result.expense).toBe(35000);
    });

    it('ignores transactions from other months', () => {
      const result = calculateStatistics(
        [transaction({ amount: 10000, occurredAt: new Date(2026, 3, 30) })],
        'month',
        new Date(2026, 4, 15)
      );

      expect(result.expense).toBe(0);
    });

    it('sums income separately from expense', () => {
      const result = calculateStatistics(
        [
          transaction({ type: 'income', amount: 500000, occurredAt: new Date(2026, 4, 1) }),
          transaction({ type: 'expense', amount: 100000, occurredAt: new Date(2026, 4, 1) }),
        ],
        'month',
        new Date(2026, 4, 15)
      );

      expect(result.income).toBe(500000);
      expect(result.expense).toBe(100000);
    });
  });

  describe('week period', () => {
    // 1 Jan 2024 is a known Monday, so the week is exactly 1-7 Jan — used
    // instead of a 2026 date so bucket-index assertions don't depend on
    // mentally recomputing an arbitrary date's weekday.
    it('places daily expense in the correct weekday bucket', () => {
      const result = calculateStatistics(
        [
          transaction({ amount: 10000, occurredAt: new Date(2024, 0, 1) }), // Mon -> index 0
          transaction({ amount: 20000, occurredAt: new Date(2024, 0, 4) }), // Thu -> index 3
        ],
        'week',
        new Date(2024, 0, 1)
      );

      expect(result.buckets).toHaveLength(7);
      expect(result.buckets[0].expense).toBe(10000);
      expect(result.buckets[3].expense).toBe(20000);
    });

    it('labels the week period as a Monday-to-Sunday date range', () => {
      const result = calculateStatistics([], 'week', new Date(2024, 0, 1));
      expect(result.periodLabel).toBe('1 Jan 2024 - 7 Jan 2024');
    });
  });

  describe('year period', () => {
    it('buckets a year into twelve monthly entries', () => {
      const result = calculateStatistics(
        [
          transaction({ amount: 10000, occurredAt: new Date(2026, 0, 5) }),
          transaction({ amount: 20000, occurredAt: new Date(2026, 11, 5) }),
        ],
        'year',
        new Date(2026, 5, 1)
      );

      expect(result.buckets).toHaveLength(12);
      expect(result.buckets[0].expense).toBe(10000);
      expect(result.buckets[11].expense).toBe(20000);
      expect(result.periodLabel).toBe('2026');
    });

    it('labels each bucket with the short Indonesian month name', () => {
      const result = calculateStatistics([], 'year', new Date(2026, 5, 1));

      // Compared against the platform's own formatting rather than hard-coded
      // strings: the exact abbreviations ("Agu" vs "Agt") depend on the ICU data.
      const expected = Array.from({ length: 12 }, (_, month) =>
        new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(new Date(2026, month, 1))
      );
      expect(result.buckets.map((bucket) => bucket.label)).toEqual(expected);
    });

    it('does not build a new Intl.DateTimeFormat on every call', () => {
      // Twelve of them per call, on the JS thread, every time Statistics loads:
      // constructing one costs far more than reusing one (see formatCurrency's
      // benchmark), so it belongs at module level.
      const spy = jest.spyOn(Intl, 'DateTimeFormat');
      try {
        calculateStatistics([], 'year', new Date(2026, 5, 1));
        calculateStatistics([], 'year', new Date(2026, 6, 1));

        expect(spy).not.toHaveBeenCalled();
      } finally {
        spy.mockRestore();
      }
    });
  });

  describe('categorySpending', () => {
    it('groups expense by category and computes percent of total, sorted descending', () => {
      const result = calculateStatistics(
        [
          transaction({ categoryId: 'food', amount: 60000, occurredAt: new Date(2026, 4, 1) }),
          transaction({ categoryId: 'transport', amount: 40000, occurredAt: new Date(2026, 4, 2) }),
        ],
        'month',
        new Date(2026, 4, 15)
      );

      expect(result.categorySpending).toEqual([
        { categoryId: 'food', amount: 60000, percent: 60 },
        { categoryId: 'transport', amount: 40000, percent: 40 },
      ]);
    });

    it('excludes income from category spending', () => {
      const result = calculateStatistics(
        [
          transaction({
            type: 'income',
            categoryId: 'salary',
            amount: 500000,
            occurredAt: new Date(2026, 4, 1),
          }),
        ],
        'month',
        new Date(2026, 4, 15)
      );

      expect(result.categorySpending).toEqual([]);
    });
  });
});
