import { startOfDay } from '@/lib/formatDate';
import type { TaskProgress } from './calculateTaskStatus';

export interface TaskSection {
  title: string;
  data: TaskProgress[];
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

type Bucket = 'Hari Ini' | 'Minggu Ini' | 'Nanti';

function bucketFor(nextDueDate: Date, today: Date): Bucket {
  const daysUntil = Math.round(
    (startOfDay(nextDueDate).getTime() - startOfDay(today).getTime()) / MS_PER_DAY
  );
  if (daysUntil <= 0) {
    return 'Hari Ini';
  }
  if (daysUntil <= 6) {
    return 'Minggu Ini';
  }
  return 'Nanti';
}

/** Buckets tasks by proximity of their next due date to today, sections in chronological order. */
export function groupTasksByProximity(progress: TaskProgress[], today: Date): TaskSection[] {
  const sorted = [...progress].sort((a, b) => a.nextDueDate.getTime() - b.nextDueDate.getTime());

  const order: Bucket[] = ['Hari Ini', 'Minggu Ini', 'Nanti'];
  const buckets = new Map<Bucket, TaskProgress[]>();
  for (const item of sorted) {
    const key = bucketFor(item.nextDueDate, today);
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.push(item);
    } else {
      buckets.set(key, [item]);
    }
  }

  return order.filter((key) => buckets.has(key)).map((key) => ({ title: key, data: buckets.get(key)! }));
}
