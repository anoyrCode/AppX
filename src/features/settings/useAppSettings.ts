import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useDb } from '@/db/DbProvider';
import {
  createAppSettingsRepository,
  type AppSettingsRow,
  type ThemePreference,
} from './appSettingsRepository';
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
   * Clears the onboarding flag so the slides run again on the spot — the gate
   * that reads it listens for settings writes, so no restart is needed.
   */
  const resetOnboarding = useCallback(async () => {
    await repo.update({ onboardingCompleted: false });
  }, [repo]);

  return { settings, loading, setTheme, setRemindersEnabled, resetOnboarding };
}
