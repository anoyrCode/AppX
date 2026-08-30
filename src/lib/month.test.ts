import { formatMonthKey, monthKey, shiftMonthKey } from './month';

describe('monthKey', () => {
  it('formats a date as YYYY-MM', () => {
    expect(monthKey(new Date(2026, 7, 19))).toBe('2026-08');
  });

  it('pads single digit months', () => {
    expect(monthKey(new Date(2026, 0, 5))).toBe('2026-01');
  });
});

describe('formatMonthKey', () => {
  it('renders a readable Indonesian month', () => {
    expect(formatMonthKey('2026-08')).toBe('Agustus 2026');
  });

  it('reuses one formatter instead of constructing a new one on every call', () => {
    const constructorSpy = jest.spyOn(Intl, 'DateTimeFormat');

    jest.isolateModules(() => {
      const fresh = require('./month') as typeof import('./month');
      fresh.formatMonthKey('2026-06');
      fresh.formatMonthKey('2026-07');
      fresh.formatMonthKey('2026-08');
    });

    expect(constructorSpy).toHaveBeenCalledTimes(1);
    constructorSpy.mockRestore();
  });
});

describe('shiftMonthKey', () => {
  it('moves forward and backward within a year', () => {
    expect(shiftMonthKey('2026-08', 1)).toBe('2026-09');
    expect(shiftMonthKey('2026-08', -1)).toBe('2026-07');
  });

  it('wraps across year boundaries', () => {
    expect(shiftMonthKey('2026-12', 1)).toBe('2027-01');
    expect(shiftMonthKey('2026-01', -1)).toBe('2025-12');
  });
});
