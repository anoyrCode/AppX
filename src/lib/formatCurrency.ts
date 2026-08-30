// Constructed once and reused: Intl.NumberFormat resolves locale data on
// construction, which is measurably expensive relative to calling .format()
// on an existing instance — see formatCurrency.test.ts for the benchmark
// this is guarding against. This runs from every visible row of every list
// on screen, so a fresh instance per call is a real, provable source of
// scroll jank rather than a theoretical one.
const CURRENCY_FORMATTER = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

export function formatCurrency(amount: number): string {
  return CURRENCY_FORMATTER.format(amount);
}
