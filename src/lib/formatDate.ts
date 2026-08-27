/** Short Indonesian date, e.g. "19 Agu 2026". */
export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/** Same calendar day, time zeroed — transactions are day-granular in Fase 1. */
export function startOfDay(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

/**
 * Steps a date forward by whole calendar months, clamping to the target
 * month's last day instead of overflowing into the month after (Date's
 * native setMonth would turn Jan 31 + 1 month into Mar 3, skipping February
 * entirely — a recurring bill/task due on the 31st must land on Feb 28).
 */
export function addMonths(date: Date, months: number): Date {
  const copy = new Date(date);
  const originalDay = copy.getDate();
  copy.setDate(1);
  copy.setMonth(copy.getMonth() + months);
  const daysInTargetMonth = new Date(copy.getFullYear(), copy.getMonth() + 1, 0).getDate();
  copy.setDate(Math.min(originalDay, daysInTargetMonth));
  return copy;
}

/** Steps a date forward by whole days. */
export function addDays(date: Date, days: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}
