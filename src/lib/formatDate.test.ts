import { addDays, addMonths, formatDate, startOfDay } from './formatDate';

describe('formatDate', () => {
  it('formats a date in Indonesian short form', () => {
    expect(formatDate(new Date(2026, 7, 19))).toBe('19 Agu 2026');
  });
});

describe('startOfDay', () => {
  it('zeroes the time component', () => {
    const result = startOfDay(new Date(2026, 7, 19, 14, 32, 5));

    expect(result.getHours()).toBe(0);
    expect(result.getMinutes()).toBe(0);
    expect(result.getDate()).toBe(19);
  });
});

describe('addMonths', () => {
  it('adds whole months to a date', () => {
    const result = addMonths(new Date(2026, 7, 19), 3);

    expect(result.getFullYear()).toBe(2026);
    expect(result.getMonth()).toBe(10);
    expect(result.getDate()).toBe(19);
  });

  it('clamps to the last day of the target month instead of overflowing into the next one', () => {
    // Jan 31 + 1 month: Date.setMonth's native behavior would overflow past
    // Feb (28 days) into Mar 3. A recurring bill/task due on the 31st must
    // land on Feb 28, not skip February entirely.
    const result = addMonths(new Date(2026, 0, 31), 1);

    expect(result.getFullYear()).toBe(2026);
    expect(result.getMonth()).toBe(1);
    expect(result.getDate()).toBe(28);
  });

  it('clamps a leap-day anchor to Feb 28 in a non-leap target year', () => {
    const result = addMonths(new Date(2024, 1, 29), 12);

    expect(result.getFullYear()).toBe(2025);
    expect(result.getMonth()).toBe(1);
    expect(result.getDate()).toBe(28);
  });
});

describe('addDays', () => {
  it('adds whole days to a date', () => {
    const result = addDays(new Date(2026, 7, 19), 5);

    expect(result.getDate()).toBe(24);
  });
});
