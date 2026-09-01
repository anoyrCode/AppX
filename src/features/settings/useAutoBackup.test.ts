const mockSaf = {
  requestDirectoryPermissionsAsync: jest.fn((..._args: unknown[]) =>
    Promise.resolve({ granted: false, directoryUri: '' }),
  ),
  readDirectoryAsync: jest.fn((..._args: unknown[]) => Promise.resolve([] as string[])),
  createFileAsync: jest.fn((..._args: unknown[]) => Promise.resolve('content://written/file.json')),
  writeAsStringAsync: jest.fn((..._args: unknown[]) => Promise.resolve()),
  deleteAsync: jest.fn((..._args: unknown[]) => Promise.resolve()),
};
jest.mock('expo-file-system/legacy', () => ({ StorageAccessFramework: mockSaf }));

let mockUuidCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `uuid-${++mockUuidCounter}`),
}));

import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import { renderHook, waitFor } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';
import { runMigrations } from '../../db/migrations';
import { createAppSettingsRepository } from './appSettingsRepository';
import { useAutoBackup } from './useAutoBackup';

let mockDb: BaseSQLiteDatabase<any, any>;
jest.mock('@/db/DbProvider', () => ({
  useDb: () => mockDb,
}));

const FOLDER = 'content://com.android.externalstorage.documents/tree/primary%3ADownload';

describe('useAutoBackup', () => {
  let foreground: ((state: AppStateStatus) => void) | undefined;

  beforeEach(() => {
    jest.clearAllMocks();
    foreground = undefined;
    const sqlite = new Database(':memory:');
    mockDb = drizzle(sqlite);
    runMigrations(mockDb);

    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
      foreground = handler as (state: AppStateStatus) => void;
      return { remove: jest.fn() } as ReturnType<typeof AppState.addEventListener>;
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('backs up on launch once a folder has been granted', async () => {
    await createAppSettingsRepository(mockDb).update({ autoBackupUri: FOLDER });

    await renderHook(() => useAutoBackup(true));

    await waitFor(() => expect(mockSaf.createFileAsync).toHaveBeenCalledTimes(1));
  });

  it('stays put until onboarding is finished', async () => {
    // Onboarding renders instead of the app, and a fresh install has nothing
    // worth backing up yet — running there would only prompt over the slides.
    await createAppSettingsRepository(mockDb).update({ autoBackupUri: FOLDER });

    await renderHook(() => useAutoBackup(false));

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(mockSaf.createFileAsync).not.toHaveBeenCalled();
  });

  it('does nothing on launch when today is already backed up', async () => {
    await createAppSettingsRepository(mockDb).update({
      autoBackupUri: FOLDER,
      lastBackupAt: new Date(),
    });

    await renderHook(() => useAutoBackup(true));

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(mockSaf.createFileAsync).not.toHaveBeenCalled();
  });

  it('checks again when the app comes back to the foreground', async () => {
    // Phones stay open for days at a time, so launch alone is not enough: a
    // backup would never come due while the app is merely resumed.
    const repository = createAppSettingsRepository(mockDb);
    await repository.update({ autoBackupUri: FOLDER, lastBackupAt: new Date() });
    await renderHook(() => useAutoBackup(true));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(mockSaf.createFileAsync).not.toHaveBeenCalled();

    await repository.update({ lastBackupAt: new Date(Date.now() - 48 * 60 * 60 * 1000) });
    foreground?.('active');

    await waitFor(() => expect(mockSaf.createFileAsync).toHaveBeenCalledTimes(1));
  });

  it('ignores the app being sent to the background', async () => {
    const repository = createAppSettingsRepository(mockDb);
    await repository.update({
      autoBackupUri: FOLDER,
      lastBackupAt: new Date(Date.now() - 48 * 60 * 60 * 1000),
    });
    await renderHook(() => useAutoBackup(true));
    await waitFor(() => expect(mockSaf.createFileAsync).toHaveBeenCalledTimes(1));

    foreground?.('background');

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(mockSaf.createFileAsync).toHaveBeenCalledTimes(1);
  });

  it('does not start a second backup while one is still in flight', async () => {
    // Android can deliver "active" more than once in quick succession. Two
    // overlapping runs would build two snapshots and drop two files into the
    // user's folder for the same day, evicting a genuinely older backup.
    let releaseWrite: () => void = () => {};
    mockSaf.writeAsStringAsync.mockImplementation(
      () => new Promise<void>((resolve) => {
        releaseWrite = resolve;
      }),
    );
    await createAppSettingsRepository(mockDb).update({
      autoBackupUri: FOLDER,
      lastBackupAt: new Date(Date.now() - 48 * 60 * 60 * 1000),
    });

    await renderHook(() => useAutoBackup(true));
    await waitFor(() => expect(mockSaf.createFileAsync).toHaveBeenCalledTimes(1));

    foreground?.('active');
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(mockSaf.createFileAsync).toHaveBeenCalledTimes(1);

    // Let the held run finish before the test ends. Left dangling, its promise
    // chain outlives the suite and Jest reports a worker that would not exit.
    // The prune only starts once the write resolves, so seeing it is proof the
    // whole chain has drained.
    releaseWrite();
    await waitFor(() => expect(mockSaf.readDirectoryAsync).toHaveBeenCalled());
  });
});
