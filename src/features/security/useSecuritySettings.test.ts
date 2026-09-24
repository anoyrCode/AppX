import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import { renderHook, waitFor } from '@testing-library/react-native';

import { runMigrations } from '../../db/migrations';
import { createAppSettingsRepository } from '../settings/appSettingsRepository';
import { useSecuritySettings, type SecuritySettings } from './useSecuritySettings';

let mockDb: BaseSQLiteDatabase<any, any>;
jest.mock('@/db/DbProvider', () => ({
  useDb: () => mockDb,
}));

describe('useSecuritySettings', () => {
  beforeEach(() => {
    const sqlite = new Database(':memory:');
    mockDb = drizzle(sqlite);
    runMigrations(mockDb);
  });

  it('is null until the settings have been read', async () => {
    // `await renderHook` runs the effects and lets a settled promise land before
    // it returns, so the null has to be caught on the first render itself.
    const seen: (SecuritySettings | null)[] = [];
    const { result } = await renderHook(() => {
      const settings = useSecuritySettings();
      seen.push(settings);
      return settings;
    });

    expect(seen[0]).toBeNull();
    await waitFor(() => expect(result.current).not.toBeNull());
  });

  it('reports the stored lock and privacy settings', async () => {
    await createAppSettingsRepository(mockDb).update({
      appLockEnabled: true,
      appLockTimeoutSeconds: 300,
      screenPrivacyEnabled: true,
    });

    const { result } = await renderHook(() => useSecuritySettings());

    await waitFor(() =>
      expect(result.current).toEqual({
        appLockEnabled: true,
        appLockTimeoutSeconds: 300,
        screenPrivacyEnabled: true,
      })
    );
  });

  it('follows a change made later, without a restart', async () => {
    // Sits above the navigator like the onboarding gate, so it cannot reload on
    // focus and has to listen for settings writes instead.
    const { result } = await renderHook(() => useSecuritySettings());
    await waitFor(() => expect(result.current?.appLockEnabled).toBe(false));

    await createAppSettingsRepository(mockDb).update({ appLockEnabled: true });

    await waitFor(() => expect(result.current?.appLockEnabled).toBe(true));
  });

  it('fails open when the settings cannot be read', async () => {
    // Everything below waits on this, so a failed read must not hold the app on
    // a blank screen. A database that cannot be read shows no data anyway.
    const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    mockDb = {
      select: () => {
        throw new Error('disk gone');
      },
    } as unknown as BaseSQLiteDatabase<any, any>;

    const { result } = await renderHook(() => useSecuritySettings());

    await waitFor(() =>
      expect(result.current).toEqual({
        appLockEnabled: false,
        appLockTimeoutSeconds: 60,
        screenPrivacyEnabled: false,
      })
    );
    errorSpy.mockRestore();
  });
});
