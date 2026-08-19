import { calculateBudgetProgress } from './calculateBudgetProgress';
import type { Budget } from './budgetRepository';
import type { Transaction } from '../transaction/transactionRepository';

function budget(overrides: Partial<Budget>): Budget {
  return {
    id: 'b1',
    categoryId: 'c1',
    month: '2026-08',
    amount: 600000,
    createdAt: new Date(),
    ...overrides,
  };
}

function transaction(overrides: Partial<Transaction>): Transaction {
  return {
    id: 't1',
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

describe('calculateBudgetProgress', () => {
  it('reports zero spent when there are no transactions', () => {
    const [progress] = calculateBudgetProgress([budget({})], [], '2026-08');

    expect(progress.spent).toBe(0);
    expect(progress.remaining).toBe(600000);
    expect(progress.percentUsed).toBe(0);
    expect(progress.status).toBe('safe');
  });

  it('sums only expenses of that category in that month', () => {
    const [progress] = calculateBudgetProgress(
      [budget({})],
      [
        transaction({ amount: 100000 }),
        transaction({ amount: 50000, categoryId: 'other' }),
        transaction({ amount: 70000, occurredAt: new Date(2026, 6, 10) }),
        transaction({ amount: 90000, type: 'income' }),
      ],
      '2026-08'
    );

    expect(progress.spent).toBe(100000);
  });

  it('flags a warning once spending reaches 80 percent', () => {
    const [progress] = calculateBudgetProgress(
      [budget({ amount: 100000 })],
      [transaction({ amount: 80000 })],
      '2026-08'
    );

    expect(progress.percentUsed).toBe(80);
    expect(progress.status).toBe('warning');
  });

  it('flags over budget past the limit and reports a negative remainder', () => {
    const [progress] = calculateBudgetProgress(
      [budget({ amount: 100000 })],
      [transaction({ amount: 120000 })],
      '2026-08'
    );

    expect(progress.remaining).toBe(-20000);
    expect(progress.status).toBe('over');
  });

  it('guards against a zero budget amount instead of dividing by zero', () => {
    const [progress] = calculateBudgetProgress(
      [budget({ amount: 0 })],
      [transaction({ amount: 5000 })],
      '2026-08'
    );

    expect(Number.isFinite(progress.percentUsed)).toBe(true);
    expect(progress.status).toBe('over');
  });

  it('ignores budgets belonging to another month', () => {
    const progress = calculateBudgetProgress([budget({ month: '2026-07' })], [], '2026-08');

    expect(progress).toHaveLength(0);
  });
});
