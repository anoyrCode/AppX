import { isValidPin, PIN_LENGTH } from './pinFormat';

describe('isValidPin', () => {
  it('accepts exactly six digits', () => {
    expect(PIN_LENGTH).toBe(6);
    expect(isValidPin('123456')).toBe(true);
    expect(isValidPin('000000')).toBe(true);
  });

  it.each(['', '12345', '1234567', '12345a', '12 456', '１２３４５６', '-12345'])(
    'rejects %j',
    (pin) => {
      expect(isValidPin(pin)).toBe(false);
    }
  );
});
