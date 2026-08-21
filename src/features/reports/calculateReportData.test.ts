import { calculateReportData } from './calculateReportData';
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

describe('calculateReportData', () => {
  describe('month period', () => {
    it('labels the period with the Indonesian month name', () => {
      const result = calculateReportData([], 'month', new Date(2026, 4, 15));
      expect(result.periodLabel).toBe('Mei 2026');
    });

    it('sums income, expense, and derives saving for the month', () => {
      const result = calculateReportData(
        [
          transaction({ type: 'income', amount: 500000, occurredAt: new Date(2026, 4, 1) }),
          transaction({ type: 'expense', amount: 120000, occurredAt: new Date(2026, 4, 10) }),
        ],
        'month',
        new Date(2026, 4, 15)
      );

      expect(result.income).toBe(500000);
      expect(result.expense).toBe(120000);
      expect(result.saving).toBe(380000);
    });

    it('ignores transactions from other months', () => {
      const result = calculateReportData(
        [transaction({ amount: 10000, occurredAt: new Date(2026, 3, 30) })],
        'month',
        new Date(2026, 4, 15)
      );

      expect(result.expense).toBe(0);
    });
  });

  describe('year period', () => {
    it('labels the period with the year and sums the whole year', () => {
      const result = calculateReportData(
        [
          transaction({ type: 'income', amount: 100000, occurredAt: new Date(2026, 0, 5) }),
          transaction({ type: 'expense', amount: 40000, occurredAt: new Date(2026, 11, 20) }),
        ],
        'year',
        new Date(2026, 5, 1)
      );

      expect(result.periodLabel).toBe('2026');
      expect(result.income).toBe(100000);
      expect(result.expense).toBe(40000);
      expect(result.saving).toBe(60000);
    });

    it('ignores transactions from other years', () => {
      const result = calculateReportData(
        [transaction({ amount: 10000, occurredAt: new Date(2025, 11, 31) })],
        'year',
        new Date(2026, 5, 1)
      );

      expect(result.expense).toBe(0);
    });
  });

  describe('categorySpending', () => {
    it('groups expense by category and computes percent of total, sorted descending', () => {
      const result = calculateReportData(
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
      const result = calculateReportData(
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
