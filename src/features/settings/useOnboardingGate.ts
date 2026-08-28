import { useCallback, useEffect, useMemo, useState } from 'react';
import { useDb } from '@/db/DbProvider';
import { createAppSettingsRepository } from './appSettingsRepository';

export interface OnboardingGate {
  /** True until the stored flag has been read — render nothing meanwhile. */
  loading: boolean;
  completed: boolean;
  /** Marks onboarding done and persists it, so later launches skip it. */
  complete: () => Promise<void>;
}

/**
 * Decides whether the onboarding slides still need showing.
 *
 * Deliberately uses a plain useEffect rather than useFocusEffect (which
 * useAppSettings uses): this runs in the root layout, outside any navigator,
 * where useFocusEffect would throw. It also only ever needs to read the flag
 * once per launch.
 */
export function useOnboardingGate(): OnboardingGate {
  const db = useDb();
  const repo = useMemo(() => createAppSettingsRepository(db), [db]);
  const [completed, setCompleted] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    repo
      .get()
      .then((settings) => {
        if (!active) {
          return;
        }
        setCompleted(settings.onboardingCompleted);
        setLoading(false);
      })
      // The app renders nothing while this is loading, so a failed read would
      // hold it there for good. Treat it as already onboarded: showing the
      // slides again is a small annoyance, an app that never opens is not.
      .catch(() => {
        if (active) {
          setCompleted(true);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [repo]);

  const complete = useCallback(async () => {
    await repo.update({ onboardingCompleted: true });
    setCompleted(true);
  }, [repo]);

  return { loading, completed, complete };
}
