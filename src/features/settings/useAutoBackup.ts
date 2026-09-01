import { useEffect, useRef } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { useDb } from '@/db/DbProvider';
import { runAutoBackupIfDue } from './autoBackup';

/**
 * Writes a backup on launch, and again whenever the app is resumed.
 *
 * Resume matters as much as launch: a phone can sit open for days, and a
 * launch-only check would let a backup fall due without anything noticing.
 *
 * Nothing is awaited and nothing is surfaced — `runAutoBackupIfDue` reports
 * its own failures and resolves either way, so a backup can never delay or
 * break the render that started it.
 *
 * @param enabled false until onboarding is done — a fresh install has nothing
 * worth backing up, and prompting over the slides would be nonsense.
 */
export function useAutoBackup(enabled: boolean): void {
  const db = useDb();
  const inFlight = useRef(false);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    // Android delivers "active" more than once in quick succession, and the
    // due-check that would otherwise stop a second run only closes once the
    // first has finished writing. Overlapping runs would drop two files into
    // the folder for the same day and evict a genuinely older backup.
    const attempt = () => {
      if (inFlight.current) {
        return;
      }
      inFlight.current = true;
      void runAutoBackupIfDue(db).finally(() => {
        inFlight.current = false;
      });
    };

    attempt();

    const subscription = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') {
        attempt();
      }
    });

    return () => subscription.remove();
  }, [db, enabled]);
}
