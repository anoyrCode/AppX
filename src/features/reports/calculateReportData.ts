import { formatMonthKey, monthKey } from '@/lib/month';
import type { CategorySpending } from '../statistics/calculateStatistics';
import type { Transaction } from '../transaction/transactionRepository';

export type ReportPeriod = 'month' | 'year';

export interface ReportData {
  periodLabel: string;
  income: number;
  expense: number;
  saving: number;
  categorySpending: CategorySpending[];
}

function periodRange(period: ReportPeriod, referenceDate: Date): { start: Date; end: Date } {
  if (period === 'year') {
    return {
      start: new Date(referenceDate.getFullYear(), 0, 1),
      end: new Date(referenceDate.getFullYear() + 1, 0, 1),
    };
  }
  return {
    start: new Date(referenceDate.getFullYear(), referenceDate.getMonth(), 1),
    end: new Date(referenceDate.getFullYear(), referenceDate.getMonth() + 1, 1),
  };
}

function formatPeriodLabel(period: ReportPeriod, referenceDate: Date): string {
  if (period === 'year') {
    return String(referenceDate.getFullYear());
  }
  return formatMonthKey(monthKey(referenceDate));
}

export function calculateReportData(
  transactions: Transaction[],
  period: ReportPeriod,
  referenceDate: Date
): ReportData {
  const range = periodRange(period, referenceDate);
  const inRange = transactions.filter(
    (transaction) =>
      transaction.occurredAt.getTime() >= range.start.getTime() &&
      transaction.occurredAt.getTime() < range.end.getTime()
  );

  const income = inRange
    .filter((transaction) => transaction.type === 'income')
    .reduce((total, transaction) => total + transaction.amount, 0);
  const expense = inRange
    .filter((transaction) => transaction.type === 'expense')
    .reduce((total, transaction) => total + transaction.amount, 0);

  const totalsByCategory = new Map<string, number>();
  for (const transaction of inRange) {
    if (transaction.type !== 'expense') {
      continue;
    }
    totalsByCategory.set(
      transaction.categoryId,
      (totalsByCategory.get(transaction.categoryId) ?? 0) + transaction.amount
    );
  }
  const categorySpending: CategorySpending[] = Array.from(totalsByCategory.entries())
    .map(([categoryId, amount]) => ({
      categoryId,
      amount,
      percent: expense === 0 ? 0 : Math.round((amount / expense) * 100),
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    periodLabel: formatPeriodLabel(period, referenceDate),
    income,
    expense,
    saving: income - expense,
    categorySpending,
  };
}
