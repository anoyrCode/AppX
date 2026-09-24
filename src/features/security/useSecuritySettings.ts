import { useEffect, useMemo, useState } from 'react';

import { useDb } from '@/db/DbProvider';
import { subscribeToAppSettings } from '@/features/settings/appSettingsEvents';
import { createAppSettingsRepository } from '@/features/settings/appSettingsRepository';

export interface SecuritySettings {
  appLockEnabled: boolean;
  appLockTimeoutSeconds: number;
  screenPrivacyEnabled: boolean;
}

const FAIL_OPEN: SecuritySettings = {
  appLockEnabled: false,
  appLockTimeoutSeconds: 60,
  screenPrivacyEnabled: false,
};

/**
 * The lock and privacy settings, for the app shell.
 *
 * A plain effect rather than useFocusEffect, and it listens for settings writes,
 * for the same reason as useOnboardingGate: it runs above the navigator, where
 * there is nothing to focus, and Settings changes it while the app is running.
 *
 * @returns null until the first read has finished. If that read fails it reports
 * everything off: the app renders nothing while this is unknown, so a failed
 * read must not hold it there, and a database that cannot be read shows no data
 * for the lock to protect anyway.
 */
export function useSecuritySettings(): SecuritySettings | null {
  const db = useDb();
  const repo = useMemo(() => createAppSettingsRepository(db), [db]);
  const [settings, setSettings] = useState<SecuritySettings | null>(null);

  useEffect(() => {
    let active = true;

    const load = () => {
      repo
        .get()
        .then((row) => {
          if (active) {
            setSettings({
              appLockEnabled: row.appLockEnabled,
              appLockTimeoutSeconds: row.appLockTimeoutSeconds,
              screenPrivacyEnabled: row.screenPrivacyEnabled,
            });
          }
        })
        .catch((error) => {
          console.error('useSecuritySettings: failed to load', error);
          if (active) {
            setSettings(FAIL_OPEN);
          }
        });
    };

    load();
    const unsubscribe = subscribeToAppSettings(load);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [repo]);

  return settings;
}
