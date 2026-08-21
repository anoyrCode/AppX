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
    setSettings(await repo.get());
    setLoading(false);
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

  return { settings, loading, setTheme, setRemindersEnabled };
}
