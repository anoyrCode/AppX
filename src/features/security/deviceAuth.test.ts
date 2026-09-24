const mockGetEnrolledLevelAsync = jest.fn((..._args: unknown[]) => Promise.resolve(1));
const mockAuthenticateAsync = jest.fn((..._args: unknown[]) => Promise.resolve({ success: true }));

jest.mock('expo-local-authentication', () => ({
  SecurityLevel: { NONE: 0, SECRET: 1, BIOMETRIC_WEAK: 2, BIOMETRIC_STRONG: 3 },
  getEnrolledLevelAsync: (...args: unknown[]) => mockGetEnrolledLevelAsync(...args),
  authenticateAsync: (...args: unknown[]) => mockAuthenticateAsync(...args),
}));

import { consumeRelockSuppression } from './appLockGuard';
import { deviceHasScreenLock, verifyDeviceOwner } from './deviceAuth';

describe('deviceHasScreenLock', () => {
  let errorSpy: jest.SpyInstance;
  beforeEach(() => {
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    errorSpy.mockRestore();
  });

  it('is false when the phone has no screen lock at all', async () => {
    mockGetEnrolledLevelAsync.mockResolvedValueOnce(0);

    expect(await deviceHasScreenLock()).toBe(false);
  });

  it.each([1, 2, 3])('is true for enrolled level %i (PIN/pattern, or biometrics on top)', async (level) => {
    mockGetEnrolledLevelAsync.mockResolvedValueOnce(level);

    expect(await deviceHasScreenLock()).toBe(true);
  });

  it('is false rather than throwing when the check itself fails', async () => {
    mockGetEnrolledLevelAsync.mockRejectedValueOnce(new Error('boom'));

    expect(await deviceHasScreenLock()).toBe(false);
  });
});

describe('verifyDeviceOwner', () => {
  let errorSpy: jest.SpyInstance;
  beforeEach(() => {
    mockAuthenticateAsync.mockClear();
    consumeRelockSuppression();
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    errorSpy.mockRestore();
  });

  it('is true when the owner proves themselves', async () => {
    mockAuthenticateAsync.mockResolvedValueOnce({ success: true });

    expect(await verifyDeviceOwner('Verifikasi')).toBe(true);
  });

  it('is false when the prompt fails or is dismissed', async () => {
    mockAuthenticateAsync.mockResolvedValueOnce({ success: false });

    expect(await verifyDeviceOwner('Verifikasi')).toBe(false);
  });

  it('lets the phone fall back to its own PIN or pattern', async () => {
    await verifyDeviceOwner('Verifikasi untuk mengatur ulang PIN');

    expect(mockAuthenticateAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        promptMessage: 'Verifikasi untuk mengatur ulang PIN',
        disableDeviceFallback: false,
      })
    );
  });

  it('announces the system prompt, so coming back from it does not relock mid-recovery', async () => {
    await verifyDeviceOwner('Verifikasi');

    expect(consumeRelockSuppression()).toBe(true);
  });

  it('is false rather than throwing when authentication errors out', async () => {
    mockAuthenticateAsync.mockRejectedValueOnce(new Error('boom'));

    expect(await verifyDeviceOwner('Verifikasi')).toBe(false);
  });
});
