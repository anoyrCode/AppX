const mockBack = jest.fn();
let mockMode: string | undefined;
jest.mock('expo-router', () => ({
  router: { back: () => mockBack() },
  useLocalSearchParams: () => ({ mode: mockMode }),
}));

jest.mock('@/db/DbProvider', () => ({ useDb: () => ({}) }));

const mockUpdate = jest.fn((..._args: unknown[]) => Promise.resolve());
jest.mock('@/features/settings/appSettingsRepository', () => ({
  createAppSettingsRepository: () => ({ update: (...args: unknown[]) => mockUpdate(...args) }),
}));

const mockSetPin = jest.fn((..._args: unknown[]) => Promise.resolve());
const mockClearPin = jest.fn((..._args: unknown[]) => Promise.resolve());
// Typed as the real result, or mockResolvedValue({ ok: false, reason, ... }) is rejected.
type MockPinCheck =
  | { ok: true }
  | { ok: false; reason: 'wrong' | 'locked'; failed: number; lockedUntil: number };
const mockVerifyPin = jest.fn(
  (..._args: unknown[]): Promise<MockPinCheck> => Promise.resolve({ ok: true })
);
jest.mock('@/features/security/pinStore', () => ({
  setPin: (...args: unknown[]) => mockSetPin(...args),
  clearPin: (...args: unknown[]) => mockClearPin(...args),
  verifyPin: (...args: unknown[]) => mockVerifyPin(...args),
  getLockout: jest.fn(() => Promise.resolve({ failed: 0, lockedUntil: 0 })),
}));

import { fireEvent, render, waitFor } from '@testing-library/react-native';

import PinScreen from '@/app/security/pin';

type Queries = ReturnType<typeof render> extends Promise<infer R> ? R : never;

async function type({ getByTestId }: Queries, digits: string) {
  for (const digit of digits) {
    await fireEvent.press(getByTestId(`pin-key-${digit}`));
  }
}

describe('security/pin route', () => {
  beforeEach(() => {
    // Reset, not just clear: one test below swaps in its own implementations,
    // and clearing would leave those behind for the tests that follow.
    for (const mock of [mockBack, mockUpdate, mockSetPin, mockClearPin, mockVerifyPin]) {
      mock.mockReset();
    }
    mockUpdate.mockResolvedValue(undefined);
    mockSetPin.mockResolvedValue(undefined);
    mockClearPin.mockResolvedValue(undefined);
    mockVerifyPin.mockResolvedValue({ ok: true });
    mockMode = undefined;
  });

  it('creates a PIN, turns the lock on, and goes back', async () => {
    mockMode = 'create';
    const queries = await render(<PinScreen />);

    await type(queries, '123456');
    await type(queries, '123456');

    await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
    expect(mockSetPin).toHaveBeenCalledWith('123456');
    expect(mockUpdate).toHaveBeenCalledWith({ appLockEnabled: true });
  });

  it('saves the PIN before switching the lock on, never the other way round', async () => {
    // A lock that is on with no PIN behind it would strand the user; the reverse
    // order can at worst leave a PIN that nothing asks for.
    mockMode = 'create';
    const order: string[] = [];
    mockSetPin.mockImplementation(() => {
      order.push('setPin');
      return Promise.resolve();
    });
    mockUpdate.mockImplementation(() => {
      order.push('update');
      return Promise.resolve();
    });
    const queries = await render(<PinScreen />);

    await type(queries, '123456');
    await type(queries, '123456');

    await waitFor(() => expect(mockBack).toHaveBeenCalled());
    expect(order).toEqual(['setPin', 'update']);
  });

  it('defaults to creating when no mode is given', async () => {
    mockMode = undefined;

    const { getByText } = await render(<PinScreen />);

    expect(getByText('Buat PIN')).toBeTruthy();
  });

  it('asks for the current PIN before letting it be changed', async () => {
    mockMode = 'change';
    const queries = await render(<PinScreen />);
    expect(queries.getByText('Masukkan PIN saat ini')).toBeTruthy();

    await type(queries, '123456');
    await waitFor(() => expect(queries.getByText('Buat PIN baru')).toBeTruthy());
    await type(queries, '654321');
    await type(queries, '654321');

    await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
    expect(mockSetPin).toHaveBeenCalledWith('654321');
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('does not let the PIN be changed when the current one is wrong', async () => {
    mockMode = 'change';
    mockVerifyPin.mockResolvedValue({ ok: false, reason: 'wrong', failed: 1, lockedUntil: 0 });
    const queries = await render(<PinScreen />);

    await type(queries, '000000');

    await waitFor(() => expect(queries.getByText('PIN salah')).toBeTruthy());
    expect(queries.queryByText('Buat PIN baru')).toBeNull();
    expect(mockSetPin).not.toHaveBeenCalled();
  });

  it('turns the lock off, and forgets the PIN, once the current PIN is confirmed', async () => {
    mockMode = 'disable';
    const queries = await render(<PinScreen />);

    await type(queries, '123456');

    await waitFor(() => expect(mockBack).toHaveBeenCalledTimes(1));
    expect(mockUpdate).toHaveBeenCalledWith({ appLockEnabled: false });
    expect(mockClearPin).toHaveBeenCalledTimes(1);
  });

  it('leaves the lock on when the wrong PIN is given to turn it off', async () => {
    mockMode = 'disable';
    mockVerifyPin.mockResolvedValue({ ok: false, reason: 'wrong', failed: 1, lockedUntil: 0 });
    const queries = await render(<PinScreen />);

    await type(queries, '000000');

    await waitFor(() => expect(queries.getByText('PIN salah')).toBeTruthy());
    expect(mockUpdate).not.toHaveBeenCalled();
    expect(mockClearPin).not.toHaveBeenCalled();
  });

  it('goes back from the header', async () => {
    mockMode = 'create';
    const { getByTestId } = await render(<PinScreen />);

    await fireEvent.press(getByTestId('screen-header-back'));

    expect(mockBack).toHaveBeenCalledTimes(1);
  });
});
