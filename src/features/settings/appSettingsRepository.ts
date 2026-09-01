import { eq } from 'drizzle-orm';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import { appSettings } from '../../db/schema';
import { notifyAppSettingsChanged } from './appSettingsEvents';

export type ThemePreference = 'light' | 'dark' | 'system';

export interface AppSettingsRow {
  id: string;
  theme: ThemePreference;
  remindersEnabled: boolean;
  onboardingCompleted: boolean;
  /** Granted SAF backup folder, or null while auto-backup is off. */
  autoBackupUri: string | null;
  lastBackupAt: Date | null;
}

const SINGLETON_ID = 'singleton';
const DEFAULTS: AppSettingsRow = {
  id: SINGLETON_ID,
  theme: 'system',
  remindersEnabled: true,
  onboardingCompleted: false,
  autoBackupUri: null,
  lastBackupAt: null,
};

export interface UpdateAppSettingsInput {
  theme?: ThemePreference;
  remindersEnabled?: boolean;
  onboardingCompleted?: boolean;
  autoBackupUri?: string | null;
  lastBackupAt?: Date | null;
}

export function createAppSettingsRepository(db: BaseSQLiteDatabase<any, any>) {
  return {
    async get(): Promise<AppSettingsRow> {
      const rows = db.select().from(appSettings).where(eq(appSettings.id, SINGLETON_ID)).all();
      if (rows[0]) {
        return rows[0] as AppSettingsRow;
      }
      db.insert(appSettings).values(DEFAULTS).run();
      return DEFAULTS;
    },

    async update(input: UpdateAppSettingsInput): Promise<void> {
      const existing = db.select().from(appSettings).where(eq(appSettings.id, SINGLETON_ID)).all()[0];
      if (!existing) {
        db.insert(appSettings)
          .values({ ...DEFAULTS, ...input })
          .run();
      } else {
        db.update(appSettings).set(input).where(eq(appSettings.id, SINGLETON_ID)).run();
      }
      // Wakes ThemePreferenceProvider, which caches the theme from startup and
      // would otherwise keep rendering the old one until the next launch.
      notifyAppSettingsChanged();
    },
  };
}

export type AppSettingsRepository = ReturnType<typeof createAppSettingsRepository>;
