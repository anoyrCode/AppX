/**
 * Indonesian time-of-day greeting. No name is appended — Fase 1 has no account
 * system, so the app genuinely does not know who the user is.
 */
export function greetingForHour(hour: number): string {
  if (hour >= 5 && hour <= 10) {
    return 'Selamat pagi';
  }
  if (hour >= 11 && hour <= 14) {
    return 'Selamat siang';
  }
  if (hour >= 15 && hour <= 18) {
    return 'Selamat sore';
  }
  return 'Selamat malam';
}
