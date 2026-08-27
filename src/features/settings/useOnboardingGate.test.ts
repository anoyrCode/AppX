import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import { renderHook, act, waitFor } from '@testing-library/react-native';
import { runMigrations } from '../../db/migrations';
import { createAppSettingsRepository } from './appSettingsRepository';
import { useOnboardingGate } from './useOnboardingGate';

let mockDb: BaseSQLiteDatabase<any, any>;
jest.mock('@/db/DbProvider', () => ({
  useDb: () => mockDb,
}));

describe('useOnboardingGate', () => {
  beforeEach(() => {
    const sqlite = new Database(':memory:');
    mockDb = drizzle(sqlite);
    runMigrations(mockDb);
  });

  it('reports onboarding as pending on a fresh install', async () => {
    const { result } = await renderHook(() => useOnboardingGate());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.completed).toBe(false);
  });

  it('reports onboarding as done when it was already completed', async () => {
    await createAppSettingsRepository(mockDb).update({ onboardingCompleted: true });

    const { result } = await renderHook(() => useOnboardingGate());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.completed).toBe(true);
  });

  it('persists completion so a later launch skips onboarding', async () => {
    const { result } = await renderHook(() => useOnboardingGate());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.complete();
    });

    expect(result.current.completed).toBe(true);
    expect((await createAppSettingsRepository(mockDb).get()).onboardingCompleted).toBe(true);
  });
});
