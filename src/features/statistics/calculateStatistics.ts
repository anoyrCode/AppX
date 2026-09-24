import { addDays, formatDate, startOfDay } from '@/lib/formatDate';
import { formatMonthKey, monthKey } from '@/lib/month';
import type { Transaction } from '../transaction/transactionRepository';

export type StatisticsPeriod = 'week' | 'month' | 'year';

export interface StatisticsBucket {
  label: string;
  expense: number;
}

export interface CategorySpending {
  categoryId: string;
  amount: number;
  percent: number;
}

export interface StatisticsData {
  periodLabel: string;
  income: number;
  expense: number;
  buckets: StatisticsBucket[];
  categorySpending: CategorySpending[];
}

const WEEKDAY_LABELS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

// Built once, like formatDate's: it is used for twelve labels on every load of
// the Year view, and constructing an Intl formatter costs far more than reusing one.
const MONTH_SHORT_FORMATTER = new Intl.DateTimeFormat('id-ID', { month: 'short' });

/** Monday of the calendar week containing `date`, time zeroed. */
function startOfWeek(date: Date): Date {
  const daysSinceMonday = (date.getDay() + 6) % 7;
  return addDays(startOfDay(date), -daysSinceMonday);
}

function periodRange(period: StatisticsPeriod, referenceDate: Date): { start: Date; end: Date } {
  if (period === 'week') {
    const start = startOfWeek(referenceDate);
    return { start, end: addDays(start, 7) };
  }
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

function sumExpense(transactions: Transaction[], start: Date, end: Date): number {
  return transactions
    .filter(
      (transaction) =>
        transaction.type === 'expense' &&
        transaction.occurredAt.getTime() >= start.getTime() &&
        transaction.occurredAt.getTime() < end.getTime()
    )
    .reduce((total, transaction) => total + transaction.amount, 0);
}

function buildBuckets(
  period: StatisticsPeriod,
  referenceDate: Date,
  range: { start: Date; end: Date },
  inRange: Transaction[]
): StatisticsBucket[] {
  if (period === 'week') {
    return Array.from({ length: 7 }, (_, index) => {
      const dayStart = addDays(range.start, index);
      return { label: WEEKDAY_LABELS[index], expense: sumExpense(inRange, dayStart, addDays(dayStart, 1)) };
    });
  }

  if (period === 'year') {
    return Array.from({ length: 12 }, (_, index) => {
      const monthStart = new Date(referenceDate.getFullYear(), index, 1);
      const monthEnd = new Date(referenceDate.getFullYear(), index + 1, 1);
      const label = MONTH_SHORT_FORMATTER.format(monthStart);
      return { label, expense: sumExpense(inRange, monthStart, monthEnd) };
    });
  }

  // month: chunk the month's days into 7-day buckets, W1..Wn (n = 4 or 5
  // depending on month length) — matches the mockup's "W1..W5" for May.
  const totalDays = Math.round((range.end.getTime() - range.start.getTime()) / (24 * 60 * 60 * 1000));
  const bucketCount = Math.ceil(totalDays / 7);
  return Array.from({ length: bucketCount }, (_, index) => {
    const bucketStart = addDays(range.start, index * 7);
    const bucketEnd = index === bucketCount - 1 ? range.end : addDays(bucketStart, 7);
    return { label: `W${index + 1}`, expense: sumExpense(inRange, bucketStart, bucketEnd) };
  });
}

function formatPeriodLabel(
  period: StatisticsPeriod,
  referenceDate: Date,
  range: { start: Date; end: Date }
): string {
  if (period === 'week') {
    return `${formatDate(range.start)} - ${formatDate(addDays(range.end, -1))}`;
  }
  if (period === 'year') {
    return String(referenceDate.getFullYear());
  }
  return formatMonthKey(monthKey(referenceDate));
}

export function calculateStatistics(
  transactions: Transaction[],
  period: StatisticsPeriod,
  referenceDate: Date
): StatisticsData {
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
    periodLabel: formatPeriodLabel(period, referenceDate, range),
    income,
    expense,
    buckets: buildBuckets(period, referenceDate, range, inRange),
    categorySpending,
  };
}
