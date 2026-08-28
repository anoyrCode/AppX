import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useDb } from '@/db/DbProvider';
import { createAppSettingsRepository, type ThemePreference } from '@/features/settings/appSettingsRepository';
import { subscribeToAppSettings } from '@/features/settings/appSettingsEvents';
import { ThemePreferenceContext } from '@/hooks/use-theme';

/**
 * Loads the stored theme preference (same "render null while loading" shape as
 * DbProvider) and exposes it via context. Must be nested inside DbProvider —
 * it needs useDb().
 *
 * This sits above the navigator, so it cannot use useFocusEffect to pick up
 * changes the way the screen-level hooks do. It instead re-reads whenever the
 * settings row is written — from the Settings toggle or from a data import —
 * because otherwise the preference it cached at startup would stay on screen
 * until the next launch.
 */
export function ThemePreferenceProvider({ children }: { children: ReactNode }) {
  const db = useDb();
  const [preference, setPreference] = useState<ThemePreference | null>(null);

  const load = useCallback(() => {
    createAppSettingsRepository(db)
      .get()
      .then((settings) => setPreference(settings.theme))
      // Nothing below this provider renders until a preference is set, so a
      // failed read would hold the whole app back. Which theme to paint in is
      // never worth that — fall back to following the system.
      .catch(() => setPreference('system'));
  }, [db]);

  useEffect(() => {
    load();
    return subscribeToAppSettings(load);
  }, [load]);

  if (preference === null) {
    return null;
  }

  return <ThemePreferenceContext.Provider value={preference}>{children}</ThemePreferenceContext.Provider>;
}
