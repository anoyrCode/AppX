import { useEffect, useState, type ReactNode } from 'react';
import { useDb } from '@/db/DbProvider';
import { createAppSettingsRepository, type ThemePreference } from '@/features/settings/appSettingsRepository';
import { ThemePreferenceContext } from '@/hooks/use-theme';

/**
 * Loads the stored theme preference once (same "render null while loading"
 * shape as DbProvider) and exposes it via context. Must be nested inside
 * DbProvider — it needs useDb().
 */
export function ThemePreferenceProvider({ children }: { children: ReactNode }) {
  const db = useDb();
  const [preference, setPreference] = useState<ThemePreference | null>(null);

  useEffect(() => {
    createAppSettingsRepository(db)
      .get()
      .then((settings) => setPreference(settings.theme));
  }, [db]);

  if (preference === null) {
    return null;
  }

  return <ThemePreferenceContext.Provider value={preference}>{children}</ThemePreferenceContext.Provider>;
}
