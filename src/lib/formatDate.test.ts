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
});

describe('addDays', () => {
  it('adds whole days to a date', () => {
    const result = addDays(new Date(2026, 7, 19), 5);

    expect(result.getDate()).toBe(24);
  });
});
