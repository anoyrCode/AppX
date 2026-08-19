import type { Transaction } from './transactionRepository';

export interface TransactionSummary {
  income: number;
  expense: number;
  /** Income minus expense for the reference month. */
  net: number;
  previousExpense: number;
  /**
   * Percentage change in spending against the previous month, rounded to a
   * whole number. `null` when the previous month had no spending at all —
   * there is no meaningful percentage against zero, and showing "+100%" or
   * "∞" would be misleading.
   */
  expenseChangePercent: number | null;
}

function isSameMonth(date: Date, year: number, month: number): boolean {
  return date.getFullYear() === year && date.getMonth() === month;
}

function sum(transactions: Transaction[]): number {
  return transactions.reduce((total, transaction) => total + transaction.amount, 0);
}

export function summariseTransactions(
  transactions: Transaction[],
  referenceDate: Date
): TransactionSummary {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();

  // Rolling back one month from January lands in December of the prior year;
  // Date handles the wrap-around for us.
  const previous = new Date(year, month - 1, 1);
  const previousYear = previous.getFullYear();
  const previousMonth = previous.getMonth();

  const thisMonth = transactions.filter((transaction) =>
    isSameMonth(transaction.occurredAt, year, month)
  );
  const lastMonth = transactions.filter((transaction) =>
    isSameMonth(transaction.occurredAt, previousYear, previousMonth)
  );

  const income = sum(thisMonth.filter((transaction) => transaction.type === 'income'));
  const expense = sum(thisMonth.filter((transaction) => transaction.type === 'expense'));
  const previousExpense = sum(lastMonth.filter((transaction) => transaction.type === 'expense'));

  return {
    income,
    expense,
    net: income - expense,
    previousExpense,
    expenseChangePercent:
      previousExpense === 0
        ? null
        : Math.round(((expense - previousExpense) / previousExpense) * 100),
  };
}
