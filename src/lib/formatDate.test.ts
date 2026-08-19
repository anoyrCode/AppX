import { formatDate, startOfDay } from './formatDate';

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
