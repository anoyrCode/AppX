import { greetingForHour } from './greeting';

describe('greetingForHour', () => {
  it('greets the morning from 5 to 10', () => {
    expect(greetingForHour(5)).toBe('Selamat pagi');
    expect(greetingForHour(10)).toBe('Selamat pagi');
  });

  it('greets midday from 11 to 14', () => {
    expect(greetingForHour(11)).toBe('Selamat siang');
    expect(greetingForHour(14)).toBe('Selamat siang');
  });

  it('greets the afternoon from 15 to 18', () => {
    expect(greetingForHour(15)).toBe('Selamat sore');
    expect(greetingForHour(18)).toBe('Selamat sore');
  });

  it('greets the evening from 19 through to 4', () => {
    expect(greetingForHour(19)).toBe('Selamat malam');
    expect(greetingForHour(23)).toBe('Selamat malam');
    expect(greetingForHour(0)).toBe('Selamat malam');
    expect(greetingForHour(4)).toBe('Selamat malam');
  });
});
