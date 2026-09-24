import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { runMigrations } from '../../db/migrations';
import { createAppSettingsRepository } from './appSettingsRepository';
import { useAppSettings } from './useAppSettings';

let mockDb: BaseSQLiteDatabase<any, any>;
jest.mock('@/db/DbProvider', () => ({
  useDb: () => mockDb,
}));
jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void) => {
    require('react').useEffect(callback, [callback]);
  },
}));

describe('useAppSettings — security settings', () => {
  beforeEach(() => {
    const sqlite = new Database(':memory:');
    mockDb = drizzle(sqlite);
    runMigrations(mockDb);
  });

  it('changes how long the app may be left before the PIN is asked for again', async () => {
    const { result } = await renderHook(() => useAppSettings());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.setAppLockTimeout(300);
    });

    expect(result.current.settings?.appLockTimeoutSeconds).toBe(300);
  });

  it.each([0, 60, 300])('accepts %i seconds', async (seconds) => {
    const { result } = await renderHook(() => useAppSettings());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.setAppLockTimeout(seconds);
    });

    expect((await createAppSettingsRepository(mockDb).get()).appLockTimeoutSeconds).toBe(seconds);
  });

  it('ignores a timeout the lock does not offer', async () => {
    const { result } = await renderHook(() => useAppSettings());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.setAppLockTimeout(7);
    });

    expect((await createAppSettingsRepository(mockDb).get()).appLockTimeoutSeconds).toBe(60);
  });

  it('turns hiding the screen contents on and off', async () => {
    const { result } = await renderHook(() => useAppSettings());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.setScreenPrivacyEnabled(true);
    });
    expect(result.current.settings?.screenPrivacyEnabled).toBe(true);

    await act(async () => {
      await result.current.setScreenPrivacyEnabled(false);
    });
    expect(result.current.settings?.screenPrivacyEnabled).toBe(false);
  });
});
