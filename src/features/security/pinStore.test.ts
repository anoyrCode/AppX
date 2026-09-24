const mockStore = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn((key: string) => Promise.resolve(mockStore.get(key) ?? null)),
  setItemAsync: jest.fn((key: string, value: string) => {
    mockStore.set(key, value);
    return Promise.resolve();
  }),
  deleteItemAsync: jest.fn((key: string) => {
    mockStore.delete(key);
    return Promise.resolve();
  }),
}));

let mockRandomCounter = 0;
jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  // A real SHA-256, not a stand-in that echoes its input: the "never stores the
  // PIN" test below is only meaningful if the digest does not contain what went in.
  digestStringAsync: jest.fn((_algorithm: string, data: string) =>
    Promise.resolve(require('crypto').createHash('sha256').update(data).digest('hex') as string)
  ),
  getRandomBytesAsync: jest.fn((size: number) =>
    Promise.resolve(new Uint8Array(size).fill(++mockRandomCounter))
  ),
}));

import {
  clearPin,
  getLockout,
  hasPin,
  resetAttempts,
  setPin,
  verifyPin,
} from './pinStore';
import { MAX_LOCKOUT_MS } from './lockThrottle';

const NOW = 1_000_000;

describe('pinStore', () => {
  beforeEach(() => {
    mockStore.clear();
    mockRandomCounter = 0;
  });

  it('has no PIN until one is set', async () => {
    expect(await hasPin()).toBe(false);

    await setPin('123456');

    expect(await hasPin()).toBe(true);
  });

  it('accepts the right PIN and refuses a wrong one', async () => {
    await setPin('123456');

    expect(await verifyPin('123456', NOW)).toEqual({ ok: true });
    expect(await verifyPin('654321', NOW)).toMatchObject({ ok: false, reason: 'wrong', failed: 1 });
  });

  it('never keeps the PIN itself, only a salted hash', async () => {
    await setPin('123456');

    const stored = [...mockStore.values()].join('|');
    expect(stored).not.toContain('123456');
    expect(mockStore.get('appx_app_lock_pin')).toContain('"salt"');
    expect(mockStore.get('appx_app_lock_pin')).toContain('"hash"');
  });

  it('salts each PIN differently, so equal PINs do not look equal', async () => {
    await setPin('123456');
    const first = mockStore.get('appx_app_lock_pin');
    await setPin('123456');
    const second = mockStore.get('appx_app_lock_pin');

    expect(first).not.toEqual(second);
  });

  it('rejects a PIN that is not six digits', async () => {
    await expect(setPin('12345')).rejects.toThrow();
    await expect(setPin('abcdef')).rejects.toThrow();
    expect(await hasPin()).toBe(false);
  });

  it('treats a malformed guess as wrong rather than throwing', async () => {
    await setPin('123456');

    expect(await verifyPin('12', NOW)).toMatchObject({ ok: false, reason: 'wrong' });
  });

  it('starts refusing attempts after five wrong PINs in a row', async () => {
    await setPin('123456');
    for (let attempt = 1; attempt <= 4; attempt++) {
      expect(await verifyPin('000000', NOW)).toMatchObject({ ok: false, reason: 'wrong', lockedUntil: 0 });
    }

    const fifth = await verifyPin('000000', NOW);

    expect(fifth).toEqual({ ok: false, reason: 'wrong', failed: 5, lockedUntil: NOW + 30_000 });
  });

  it('refuses even the right PIN while locked out, without counting it', async () => {
    await setPin('123456');
    for (let attempt = 1; attempt <= 5; attempt++) {
      await verifyPin('000000', NOW);
    }

    const during = await verifyPin('123456', NOW + 10_000);

    expect(during).toEqual({ ok: false, reason: 'locked', failed: 5, lockedUntil: NOW + 30_000 });
    expect((await getLockout(NOW + 10_000)).failed).toBe(5);
  });

  it('accepts the right PIN once the lockout has run out, and forgets the failures', async () => {
    await setPin('123456');
    for (let attempt = 1; attempt <= 5; attempt++) {
      await verifyPin('000000', NOW);
    }

    expect(await verifyPin('123456', NOW + 30_000)).toEqual({ ok: true });
    expect(await getLockout(NOW + 30_000)).toEqual({ failed: 0, lockedUntil: 0 });
  });

  it('keeps counting failures across a restart, because they live in the store', async () => {
    await setPin('123456');
    await verifyPin('000000', NOW);
    await verifyPin('000000', NOW);

    // No in-memory state to lose: everything read here comes back from the store.
    expect(JSON.parse(mockStore.get('appx_app_lock_attempts') as string)).toMatchObject({ failed: 2 });
    expect((await getLockout(NOW)).failed).toBe(2);
  });

  it('pulls back a lockout written while the clock read far ahead', async () => {
    await setPin('123456');
    mockStore.set(
      'appx_app_lock_attempts',
      JSON.stringify({ failed: 9, lockedUntil: NOW + 10 * 60 * 60_000 })
    );

    expect((await getLockout(NOW)).lockedUntil).toBe(NOW + MAX_LOCKOUT_MS);
  });

  it('survives a corrupted attempts record by starting the count again', async () => {
    await setPin('123456');
    mockStore.set('appx_app_lock_attempts', '{not json');

    expect(await getLockout(NOW)).toEqual({ failed: 0, lockedUntil: 0 });
  });

  it('clears the failures when a new PIN is set', async () => {
    await setPin('123456');
    await verifyPin('000000', NOW);

    await setPin('654321');

    expect(await getLockout(NOW)).toEqual({ failed: 0, lockedUntil: 0 });
  });

  it('removes both the PIN and the failures on clear', async () => {
    await setPin('123456');
    await verifyPin('000000', NOW);

    await clearPin();

    expect(await hasPin()).toBe(false);
    expect(mockStore.size).toBe(0);
  });

  it('can reset the failures on their own', async () => {
    await setPin('123456');
    await verifyPin('000000', NOW);

    await resetAttempts();

    expect(await getLockout(NOW)).toEqual({ failed: 0, lockedUntil: 0 });
  });
});
