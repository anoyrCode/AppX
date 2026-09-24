import { suppressNextRelock } from './appLockGuard';

/**
 * Loads expo-local-authentication on demand.
 *
 * Kept out of module scope because it is a native module: a build without it
 * throws on import, which would take every importer down with it — the Settings
 * screen reaches this file. Deferred, only the feature that needs it fails.
 */
function loadAuthentication() {
  return require('expo-local-authentication') as typeof import('expo-local-authentication');
}

/**
 * Whether the phone has any screen lock (PIN, pattern, password, or biometrics
 * on top of one). The app lock is only offered when it does: forgetting the
 * AppX PIN is recovered by proving ownership through the phone's own lock, so
 * without one there would be no way back in.
 */
export async function deviceHasScreenLock(): Promise<boolean> {
  try {
    const Authentication = loadAuthentication();
    const level = await Authentication.getEnrolledLevelAsync();
    return level !== Authentication.SecurityLevel.NONE;
  } catch (error) {
    console.error('deviceHasScreenLock: could not check the screen lock', error);
    return false;
  }
}

/**
 * Asks the phone to confirm its owner — biometrics, or its own PIN/pattern as
 * the fallback. Used to recover a forgotten AppX PIN.
 */
export async function verifyDeviceOwner(promptMessage: string): Promise<boolean> {
  try {
    const Authentication = loadAuthentication();
    // The system prompt is an activity of its own, so leaving for it must not
    // count as leaving the app.
    suppressNextRelock();
    const result = await Authentication.authenticateAsync({
      promptMessage,
      cancelLabel: 'Batal',
      disableDeviceFallback: false,
    });
    return result.success;
  } catch (error) {
    console.error('verifyDeviceOwner: could not verify the device owner', error);
    return false;
  }
}
