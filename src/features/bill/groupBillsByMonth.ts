import { formatMonthKey, monthKey } from '@/lib/month';
import type { BillProgress } from './calculateBillStatus';

export interface BillSection {
  title: string;
  data: BillProgress[];
}

/** Buckets bills by the month of their next due date, sections in chronological order. */
export function groupBillsByMonth(progress: BillProgress[]): BillSection[] {
  const sorted = [...progress].sort((a, b) => a.nextDueDate.getTime() - b.nextDueDate.getTime());

  const order: string[] = [];
  const buckets = new Map<string, BillProgress[]>();
  for (const item of sorted) {
    const key = monthKey(item.nextDueDate);
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.push(item);
    } else {
      buckets.set(key, [item]);
      order.push(key);
    }
  }

  return order.map((key) => ({ title: formatMonthKey(key), data: buckets.get(key)! }));
}
