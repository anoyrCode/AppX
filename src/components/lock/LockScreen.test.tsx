const mockHasPin = jest.fn((..._args: unknown[]) => Promise.resolve(true));
const mockSetPin = jest.fn((..._args: unknown[]) => Promise.resolve());
// Typed as the real result, or mockResolvedValue({ ok: false, reason, ... }) is rejected.
type MockPinCheck =
  | { ok: true }
  | { ok: false; reason: 'wrong' | 'locked'; failed: number; lockedUntil: number };
const mockVerifyPin = jest.fn(
  (..._args: unknown[]): Promise<MockPinCheck> => Promise.resolve({ ok: true })
);
jest.mock('@/features/security/pinStore', () => ({
  hasPin: (...args: unknown[]) => mockHasPin(...args),
  setPin: (...args: unknown[]) => mockSetPin(...args),
  verifyPin: (...args: unknown[]) => mockVerifyPin(...args),
  getLockout: jest.fn(() => Promise.resolve({ failed: 0, lockedUntil: 0 })),
}));

const mockDeviceHasScreenLock = jest.fn((..._args: unknown[]) => Promise.resolve(true));
const mockVerifyDeviceOwner = jest.fn((..._args: unknown[]) => Promise.resolve(true));
jest.mock('@/features/security/deviceAuth', () => ({
  deviceHasScreenLock: (...args: unknown[]) => mockDeviceHasScreenLock(...args),
  verifyDeviceOwner: (...args: unknown[]) => mockVerifyDeviceOwner(...args),
}));

import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { BackHandler } from 'react-native';

import { LockScreen } from './LockScreen';

type Queries = ReturnType<typeof render> extends Promise<infer R> ? R : never;

async function type({ getByTestId }: Queries, digits: string) {
  for (const digit of digits) {
    await fireEvent.press(getByTestId(`pin-key-${digit}`));
  }
}

describe('LockScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockHasPin.mockResolvedValue(true);
    mockVerifyPin.mockResolvedValue({ ok: true });
    mockDeviceHasScreenLock.mockResolvedValue(true);
    mockVerifyDeviceOwner.mockResolvedValue(true);
  });

  it('opens with the PIN pad', async () => {
    const { getByText, getByTestId } = await render(<LockScreen onUnlocked={jest.fn()} />);

    expect(getByTestId('lock-screen')).toBeTruthy();
    expect(getByText('Masukkan PIN')).toBeTruthy();
  });

  it('unlocks on the right PIN', async () => {
    const onUnlocked = jest.fn();
    const queries = await render(<LockScreen onUnlocked={onUnlocked} />);

    await type(queries, '123456');

    await waitFor(() => expect(onUnlocked).toHaveBeenCalledTimes(1));
  });

  describe('forgotten PIN', () => {
    it('recovers through the phone lock, then sets a new PIN and unlocks', async () => {
      const onUnlocked = jest.fn();
      const queries = await render(<LockScreen onUnlocked={onUnlocked} />);

      await fireEvent.press(queries.getByTestId('lock-forgot'));
      await waitFor(() => expect(queries.getByText('Buat PIN baru')).toBeTruthy());
      await type(queries, '246810');
      await type(queries, '246810');

      await waitFor(() => expect(mockSetPin).toHaveBeenCalledWith('246810'));
      expect(mockVerifyDeviceOwner).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(onUnlocked).toHaveBeenCalledTimes(1));
    });

    it('stays locked, with a message, when the phone lock check fails', async () => {
      mockVerifyDeviceOwner.mockResolvedValue(false);
      const onUnlocked = jest.fn();
      const queries = await render(<LockScreen onUnlocked={onUnlocked} />);

      await fireEvent.press(queries.getByTestId('lock-forgot'));

      await waitFor(() => expect(queries.getByTestId('lock-notice')).toBeTruthy());
      expect(queries.getByText(/Verifikasi gagal/)).toBeTruthy();
      expect(onUnlocked).not.toHaveBeenCalled();
      expect(queries.queryByText('Buat PIN baru')).toBeNull();
    });

    it('explains, without prompting, when the phone has no screen lock', async () => {
      mockDeviceHasScreenLock.mockResolvedValue(false);
      const queries = await render(<LockScreen onUnlocked={jest.fn()} />);

      await fireEvent.press(queries.getByTestId('lock-forgot'));

      await waitFor(() => expect(queries.getByText(/tidak punya kunci layar/)).toBeTruthy());
      expect(mockVerifyDeviceOwner).not.toHaveBeenCalled();
    });
  });

  describe('when the PIN has gone missing from the store', () => {
    it('offers recovery straight away instead of an unbeatable PIN pad', async () => {
      mockHasPin.mockResolvedValue(false);

      const { findByText, queryByText, getByTestId } = await render(
        <LockScreen onUnlocked={jest.fn()} />
      );

      expect(await findByText('PIN tidak ditemukan')).toBeTruthy();
      expect(queryByText('Masukkan PIN')).toBeNull();
      expect(getByTestId('lock-recover')).toBeTruthy();
    });

    it('lets the owner set a new PIN after proving themselves', async () => {
      mockHasPin.mockResolvedValue(false);
      const onUnlocked = jest.fn();
      const queries = await render(<LockScreen onUnlocked={onUnlocked} />);
      await waitFor(() => expect(queries.getByTestId('lock-recover')).toBeTruthy());

      await fireEvent.press(queries.getByTestId('lock-recover'));
      await waitFor(() => expect(queries.getByText('Buat PIN baru')).toBeTruthy());
      await type(queries, '111222');
      await type(queries, '111222');

      await waitFor(() => expect(onUnlocked).toHaveBeenCalledTimes(1));
    });
  });

  describe('as a cover over the running app', () => {
    let handler: (() => boolean) | undefined;
    let exitSpy: jest.SpyInstance;

    beforeEach(() => {
      handler = undefined;
      jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, callback) => {
        handler = callback as () => boolean;
        return { remove: jest.fn() } as ReturnType<typeof BackHandler.addEventListener>;
      });
      exitSpy = jest.spyOn(BackHandler, 'exitApp').mockImplementation(() => undefined);
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('closes the app on the Android back button rather than navigating the screen underneath', async () => {
      await render(<LockScreen overlay onUnlocked={jest.fn()} />);

      expect(handler?.()).toBe(true);
      expect(exitSpy).toHaveBeenCalledTimes(1);
    });

    it('leaves the back button alone when it is the only thing on screen', async () => {
      await render(<LockScreen onUnlocked={jest.fn()} />);

      expect(handler).toBeUndefined();
    });
  });
});
