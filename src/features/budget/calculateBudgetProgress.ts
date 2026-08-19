import { monthKey } from '@/lib/month';
import type { Transaction } from '../transaction/transactionRepository';
import type { Budget } from './budgetRepository';

/** Share of a limit at which the UI starts warning the user (FR-5). */
export const BUDGET_WARNING_THRESHOLD = 80;

export type BudgetStatus = 'safe' | 'warning' | 'over';

export interface BudgetProgress {
  budget: Budget;
  spent: number;
  /** Limit minus spent. Negative once the limit is passed. */
  remaining: number;
  percentUsed: number;
  status: BudgetStatus;
}

export function calculateBudgetProgress(
  budgets: Budget[],
  transactions: Transaction[],
  month: string
): BudgetProgress[] {
  return budgets
    .filter((budget) => budget.month === month)
    .map((budget) => {
      const spent = transactions
        .filter(
          (transaction) =>
            transaction.type === 'expense' &&
            transaction.categoryId === budget.categoryId &&
            monthKey(transaction.occurredAt) === month
        )
        .reduce((total, transaction) => total + transaction.amount, 0);

      // A zero limit would make the percentage infinite; treat any spending
      // against it as fully over budget rather than emitting Infinity.
      const percentUsed =
        budget.amount === 0 ? (spent > 0 ? 100 : 0) : Math.round((spent / budget.amount) * 100);

      const status: BudgetStatus =
        percentUsed > 100 || (budget.amount === 0 && spent > 0)
          ? 'over'
          : percentUsed >= BUDGET_WARNING_THRESHOLD
            ? 'warning'
            : 'safe';

      return { budget, spent, remaining: budget.amount - spent, percentUsed, status };
    });
}
