import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useDb } from '@/db/DbProvider';
import {
  createAppSettingsRepository,
  type AppSettingsRow,
  type ThemePreference,
} from './appSettingsRepository';
import { disableAutoBackup, enableAutoBackup } from './autoBackup';
import { cancelAllReminders, rescheduleAllReminders } from './reminderSync';

export function useAppSettings() {
  const db = useDb();
  const repo = useMemo(() => createAppSettingsRepository(db), [db]);
  const [settings, setSettings] = useState<AppSettingsRow | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setSettings(await repo.get());
    } catch (error) {
      // Contained here so a failed read cannot escape as an unhandled
      // rejection, and logged so it does not vanish entirely. The screen
      // falls back to its empty state rather than spinning for good.
      console.error('useAppSettings: failed to load', error);
    } finally {
      setLoading(false);
    }
  }, [repo]);

  // Tab screens stay mounted, so reload on focus rather than only on mount —
  // otherwise this data goes stale as soon as another screen changes it.
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const setTheme = useCallback(
    async (theme: ThemePreference) => {
      await repo.update({ theme });
      await refresh();
    },
    [repo, refresh]
  );

  const setRemindersEnabled = useCallback(
    async (enabled: boolean) => {
      await repo.update({ remindersEnabled: enabled });
      if (enabled) {
        await rescheduleAllReminders(db);
      } else {
        await cancelAllReminders(db);
      }
      await refresh();
    },
    [repo, db, refresh]
  );

  /**
   * Turns automatic backups on or off.
   *
   * Switching on opens Android's folder picker, so it can end with nothing
   * changed — the user is free to back out of it. The refresh afterwards is
   * what makes the switch settle on what actually happened rather than on
   * what was asked for.
   */
  const setAutoBackupEnabled = useCallback(
    async (enabled: boolean) => {
      if (enabled) {
        await enableAutoBackup(db);
      } else {
        await disableAutoBackup(db);
      }
      await refresh();
    },
    [db, refresh]
  );

  /**
   * Clears the onboarding flag so the slides run again on the spot — the gate
   * that reads it listens for settings writes, so no restart is needed.
   */
  const resetOnboarding = useCallback(async () => {
    await repo.update({ onboardingCompleted: false });
  }, [repo]);

  /** Only the timeouts the lock offers are accepted; anything else is ignored. */
  const setAppLockTimeout = useCallback(
    async (seconds: number) => {
      if (seconds !== 0 && seconds !== 60 && seconds !== 300) {
        return;
      }
      await repo.update({ appLockTimeoutSeconds: seconds });
      await refresh();
    },
    [repo, refresh]
  );

  const setScreenPrivacyEnabled = useCallback(
    async (enabled: boolean) => {
      await repo.update({ screenPrivacyEnabled: enabled });
      await refresh();
    },
    [repo, refresh]
  );

  return {
    settings,
    loading,
    setTheme,
    setRemindersEnabled,
    setAutoBackupEnabled,
    resetOnboarding,
    setAppLockTimeout,
    setScreenPrivacyEnabled,
  };
}
