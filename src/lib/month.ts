/** Calendar month identifier used by budgets, e.g. `2026-08`. */
export function monthKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${date.getFullYear()}-${month}`;
}

// Constructed once and reused, same reasoning as formatDate's formatter.
const MONTH_FORMATTER = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' });

/** Human-readable month, e.g. `Agustus 2026`. */
export function formatMonthKey(key: string): string {
  const [year, month] = key.split('-').map(Number);
  return MONTH_FORMATTER.format(new Date(year, month - 1, 1));
}

/** Steps a month key by whole months, wrapping across years. */
export function shiftMonthKey(key: string, delta: number): string {
  const [year, month] = key.split('-').map(Number);
  return monthKey(new Date(year, month - 1 + delta, 1));
}
