import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { consumeRelockSuppression } from './appLockGuard';
import type { SecuritySettings } from './useSecuritySettings';

/**
 * With "right away" the app still forgives a return this quick, so a brief
 * system dialog (a permission prompt, say) does not throw up the PIN screen.
 */
export const IMMEDIATE_GRACE_MS = 2000;

const DEFAULT_TIMEOUT_SECONDS = 60;

export interface AppLock {
  /** Settings not read yet — render nothing meanwhile. */
  checking: boolean;
  /** Cold start with the lock on: render only the lock screen, mount nothing else. */
  mustGate: boolean;
  /** Came back after the timeout: cover the still-running app with the lock screen. */
  overlay: boolean;
  /** Called by the lock screen once the PIN is right (or has been recovered). */
  unlock: () => void;
}

/**
 * Decides when the PIN is asked for.
 *
 * Two different shapes on purpose. At launch nothing of the app is mounted until
 * the PIN is right, so no content can flash. After coming back from the
 * background, the app is still alive underneath, so it is covered instead of
 * torn down — a half-typed transaction survives being locked.
 *
 * @param active false while onboarding shows: a fresh install has no PIN.
 */
export function useAppLock(settings: SecuritySettings | null, active: boolean): AppLock {
  const loaded = settings !== null;
  const enabled = active && settings?.appLockEnabled === true;
  const timeoutSeconds = settings?.appLockTimeoutSeconds ?? DEFAULT_TIMEOUT_SECONDS;

  const [unlockedThisLaunch, setUnlockedThisLaunch] = useState(false);
  const [relocked, setRelocked] = useState(false);
  const [previousEnabled, setPreviousEnabled] = useState<boolean | null>(null);

  // Derived during render rather than in an effect: an effect would let one
  // render through with the lock on and nothing unlocked, and the shell would
  // tear the app down (mid-way through the very screen that set the PIN) before
  // the effect could say otherwise.
  if (active && loaded && previousEnabled !== enabled) {
    setPreviousEnabled(enabled);
    if (previousEnabled === false && enabled) {
      // Switched on while the app is open: the user is already in it.
      setUnlockedThisLaunch(true);
    }
    if (!enabled) {
      setRelocked(false);
    }
  }

  // The AppState listener is registered once; these keep what it reads current.
  const enabledRef = useRef(enabled);
  const timeoutRef = useRef(timeoutSeconds);
  const unlockedRef = useRef(unlockedThisLaunch);
  useEffect(() => {
    enabledRef.current = enabled;
    timeoutRef.current = timeoutSeconds;
    unlockedRef.current = unlockedThisLaunch;
  }, [enabled, timeoutSeconds, unlockedThisLaunch]);

  useEffect(() => {
    let backgroundedAt: number | null = null;
    let announced = false;

    const subscription = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'background') {
        backgroundedAt = Date.now();
        // Whether this departure was announced (share sheet, picker, permission
        // dialog) has to be settled now: those return within moments, and an
        // announcement left waiting would swallow a genuine lock later.
        announced = consumeRelockSuppression();
        return;
      }
      if (state !== 'active' || backgroundedAt === null) {
        return;
      }

      const away = Date.now() - backgroundedAt;
      const wasAnnounced = announced;
      backgroundedAt = null;
      announced = false;

      if (wasAnnounced || !enabledRef.current || !unlockedRef.current) {
        return;
      }
      const threshold =
        timeoutRef.current === 0 ? IMMEDIATE_GRACE_MS : timeoutRef.current * 1000;
      // A negative gap means the clock was set back while away; treating that as
      // "not long enough" would let anyone dodge the lock by changing the time.
      if (away < 0 || away >= threshold) {
        setRelocked(true);
      }
    });

    return () => subscription.remove();
  }, []);

  const unlock = useCallback(() => {
    setUnlockedThisLaunch(true);
    setRelocked(false);
  }, []);

  return {
    checking: active && !loaded,
    mustGate: enabled && !unlockedThisLaunch,
    overlay: enabled && unlockedThisLaunch && relocked,
    unlock,
  };
}
