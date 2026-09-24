import { useCallback, useRef } from 'react';

/** How long after a save starts that a repeat tap is treated as the same tap. */
export const SUBMIT_COOLDOWN_MS = 1000;

/**
 * Stops a save button from saving the same thing twice.
 *
 * "Ignore taps while the save is running" alone does not work here: these saves
 * finish within a single tick, so by the time a second tap is delivered the
 * first has long since ended. The window that actually matters is the moment
 * after the first tap, while the screen is still animating away and the button
 * is on screen and live. So a repeat tap is also ignored for a short cooldown
 * after a save starts.
 *
 * Only wrap the call that really saves — after validation. An invalid tap that
 * started the cooldown would make the user's corrected second tap do nothing.
 *
 * Rejections from the action are passed through untouched.
 */
export function useSubmitGuard() {
  const inFlight = useRef(false);
  const lastStartedAt = useRef<number | null>(null);

  return useCallback(async (action: () => void | Promise<void>): Promise<void> => {
    if (inFlight.current) {
      return;
    }

    const now = Date.now();
    if (lastStartedAt.current !== null) {
      const elapsed = now - lastStartedAt.current;
      // A negative gap means the clock was moved back since the last save;
      // treating that as "still cooling down" could wedge the button for hours.
      if (elapsed >= 0 && elapsed < SUBMIT_COOLDOWN_MS) {
        return;
      }
    }

    inFlight.current = true;
    lastStartedAt.current = now;
    try {
      await action();
    } finally {
      inFlight.current = false;
    }
  }, []);
}
