import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

import { clampLockedUntil, lockoutMsFor } from './lockThrottle';
import { isValidPin } from './pinFormat';

const PIN_KEY = 'appx_app_lock_pin';
const ATTEMPTS_KEY = 'appx_app_lock_attempts';

interface StoredPin {
  salt: string;
  hash: string;
}

interface Attempts {
  failed: number;
  lockedUntil: number;
}

export type PinCheck =
  | { ok: true }
  | { ok: false; reason: 'wrong' | 'locked'; failed: number; lockedUntil: number };

async function hashPin(pin: string, salt: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);
}

async function readJson<T>(key: string): Promise<T | null> {
  const raw = await SecureStore.getItemAsync(key);
  if (!raw) {
    return null;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function readAttempts(): Promise<Attempts> {
  const stored = await readJson<Attempts>(ATTEMPTS_KEY);
  if (stored && typeof stored.failed === 'number' && typeof stored.lockedUntil === 'number') {
    return stored;
  }
  return { failed: 0, lockedUntil: 0 };
}

export async function hasPin(): Promise<boolean> {
  const stored = await readJson<StoredPin>(PIN_KEY);
  return !!stored && typeof stored.salt === 'string' && typeof stored.hash === 'string';
}

/**
 * Stores a salted hash of the PIN, never the PIN itself, in the Keystore-backed
 * SecureStore rather than the database (which is exported). Also forgets earlier
 * failures: a fresh PIN starts with a clean slate.
 *
 * The PIN gates the screen, not the data: the database key is independent of it.
 */
export async function setPin(pin: string): Promise<void> {
  if (!isValidPin(pin)) {
    throw new Error('The PIN must be exactly six digits');
  }
  const bytes = await Crypto.getRandomBytesAsync(16);
  const salt = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  const stored: StoredPin = { salt, hash: await hashPin(pin, salt) };
  await SecureStore.setItemAsync(PIN_KEY, JSON.stringify(stored));
  await resetAttempts();
}

export async function resetAttempts(): Promise<void> {
  await SecureStore.deleteItemAsync(ATTEMPTS_KEY);
}

export async function clearPin(): Promise<void> {
  await SecureStore.deleteItemAsync(PIN_KEY);
  await SecureStore.deleteItemAsync(ATTEMPTS_KEY);
}

export async function getLockout(
  now: number = Date.now()
): Promise<{ failed: number; lockedUntil: number }> {
  const attempts = await readAttempts();
  return { failed: attempts.failed, lockedUntil: clampLockedUntil(attempts.lockedUntil, now) };
}

/**
 * Checks a guess. While a lockout is running the guess is not even looked at —
 * a right PIN typed during the wait is refused, and does not count as a failure.
 */
export async function verifyPin(pin: string, now: number = Date.now()): Promise<PinCheck> {
  const attempts = await readAttempts();
  const lockedUntil = clampLockedUntil(attempts.lockedUntil, now);
  if (lockedUntil > now) {
    return { ok: false, reason: 'locked', failed: attempts.failed, lockedUntil };
  }

  const stored = await readJson<StoredPin>(PIN_KEY);
  if (stored && isValidPin(pin) && (await hashPin(pin, stored.salt)) === stored.hash) {
    await resetAttempts();
    return { ok: true };
  }

  const failed = attempts.failed + 1;
  const wait = lockoutMsFor(failed);
  const nextLockedUntil = wait > 0 ? now + wait : 0;
  await SecureStore.setItemAsync(
    ATTEMPTS_KEY,
    JSON.stringify({ failed, lockedUntil: nextLockedUntil } satisfies Attempts)
  );
  return { ok: false, reason: 'wrong', failed, lockedUntil: nextLockedUntil };
}
