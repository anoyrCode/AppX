import { summariseTransactions } from './summariseTransactions';
import type { Transaction } from './transactionRepository';

function transaction(overrides: Partial<Transaction>): Transaction {
  return {
    id: 't',
    walletId: 'w1',
    categoryId: 'c1',
    type: 'expense',
    amount: 0,
    note: null,
    occurredAt: new Date(2026, 7, 10),
    createdAt: new Date(2026, 7, 10),
    ...overrides,
  };
}

const reference = new Date(2026, 7, 19); // 19 August 2026

describe('summariseTransactions', () => {
  it('returns zeroes when there are no transactions', () => {
    const summary = summariseTransactions([], reference);

    expect(summary).toEqual({
      income: 0,
      expense: 0,
      net: 0,
      previousExpense: 0,
      expenseChangePercent: null,
    });
  });

  it('totals income and expense for the reference month only', () => {
    const summary = summariseTransactions(
      [
        transaction({ type: 'income', amount: 500000, occurredAt: new Date(2026, 7, 1) }),
        transaction({ type: 'expense', amount: 125000, occurredAt: new Date(2026, 7, 15) }),
        // July — must be excluded from this month's totals
        transaction({ type: 'expense', amount: 999000, occurredAt: new Date(2026, 6, 15) }),
      ],
      reference
    );

    expect(summary.income).toBe(500000);
    expect(summary.expense).toBe(125000);
    expect(summary.net).toBe(375000);
  });

  it('reports the previous month expense and the change percentage', () => {
    const summary = summariseTransactions(
      [
        transaction({ type: 'expense', amount: 150000, occurredAt: new Date(2026, 7, 15) }),
        transaction({ type: 'expense', amount: 100000, occurredAt: new Date(2026, 6, 15) }),
      ],
      reference
    );

    expect(summary.previousExpense).toBe(100000);
    expect(summary.expenseChangePercent).toBe(50);
  });

  it('reports a negative percentage when spending dropped', () => {
    const summary = summariseTransactions(
      [
        transaction({ type: 'expense', amount: 50000, occurredAt: new Date(2026, 7, 15) }),
        transaction({ type: 'expense', amount: 100000, occurredAt: new Date(2026, 6, 15) }),
      ],
      reference
    );

    expect(summary.expenseChangePercent).toBe(-50);
  });

  it('has no percentage to report when last month had no spending', () => {
    const summary = summariseTransactions(
      [transaction({ type: 'expense', amount: 50000, occurredAt: new Date(2026, 7, 15) })],
      reference
    );

    expect(summary.expenseChangePercent).toBeNull();
  });

  it('caps an absurd percentage against a tiny last-month baseline', () => {
    // A 5rb expense last month followed by a real 3jt one this month
    // computes to a literal 59900% — technically correct, unreadable, and
    // long enough to break the stat tile it renders into.
    const summary = summariseTransactions(
      [
        transaction({ type: 'expense', amount: 3000000, occurredAt: new Date(2026, 7, 15) }),
        transaction({ type: 'expense', amount: 5000, occurredAt: new Date(2026, 6, 15) }),
      ],
      reference
    );

    expect(summary.expenseChangePercent).toBe(999);
  });

  it('treats December as the previous month of January', () => {
    const summary = summariseTransactions(
      [transaction({ type: 'expense', amount: 80000, occurredAt: new Date(2025, 11, 20) })],
      new Date(2026, 0, 10)
    );

    expect(summary.previousExpense).toBe(80000);
  });
});
