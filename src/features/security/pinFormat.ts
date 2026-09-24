/** The app lock PIN is always this many digits. */
export const PIN_LENGTH = 6;

const PIN_PATTERN = new RegExp(`^[0-9]{${PIN_LENGTH}}$`);

export function isValidPin(pin: string): boolean {
  return PIN_PATTERN.test(pin);
}
