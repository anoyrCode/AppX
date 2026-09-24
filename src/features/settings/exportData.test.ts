const mockFileWrite = jest.fn();
const mockCacheEntries: { name: string; delete: jest.Mock }[] = [];
const mockShareAsync = jest.fn((..._args: unknown[]) => Promise.resolve());
let capturedFileArgs: unknown[] = [];

jest.mock('expo-file-system', () => ({
  File: class {
    uri: string;
    constructor(...args: unknown[]) {
      capturedFileArgs = args;
      this.uri = 'file:///mock/appx-backup.json';
    }
    write(content: string) {
      mockFileWrite(content);
    }
  },
  Directory: class {
    list() {
      return mockCacheEntries;
    }
  },
  Paths: { document: 'file:///mock/documents/', cache: 'file:///mock/cache/' },
}));
jest.mock('expo-sharing', () => ({
  shareAsync: (...args: unknown[]) => mockShareAsync(...args),
}));

let mockUuidCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `uuid-${++mockUuidCounter}`),
}));

import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { runMigrations } from '../../db/migrations';
import { createWalletRepository } from '../wallet/walletRepository';
import { createCategoryRepository } from '../category/categoryRepository';
import { createAppSettingsRepository } from './appSettingsRepository';
import { buildExportSnapshot, exportDataToFile } from './exportData';
import { consumeRelockSuppression } from '../security/appLockGuard';

describe('buildExportSnapshot', () => {
  function setup() {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    runMigrations(db);
    return db;
  }

  it('includes every table, empty arrays when there is no data', async () => {
    const db = setup();

    const snapshot = await buildExportSnapshot(db);

    expect(snapshot.version).toBe(1);
    expect(snapshot.data.wallets).toEqual([]);
    expect(snapshot.data.categories).toEqual([]);
    expect(snapshot.data.transactions).toEqual([]);
    expect(snapshot.data.budgets).toEqual([]);
    expect(snapshot.data.goals).toEqual([]);
    expect(snapshot.data.goalAllocations).toEqual([]);
    expect(snapshot.data.bills).toEqual([]);
    expect(snapshot.data.billPayments).toEqual([]);
    expect(snapshot.data.tasks).toEqual([]);
    expect(snapshot.data.taskCompletions).toEqual([]);
  });

  it('includes real rows with their original id preserved', async () => {
    const db = setup();
    const wallet = await createWalletRepository(db).create({
      name: 'Cash',
      type: 'cash',
      initialBalance: 100000,
    });
    await createCategoryRepository(db).create({
      name: 'Food',
      icon: 'restaurant',
      color: '#1F9D55',
      type: 'expense',
    });

    const snapshot = await buildExportSnapshot(db);

    expect(snapshot.data.wallets).toHaveLength(1);
    expect(snapshot.data.wallets[0].id).toBe(wallet.id);
    expect(snapshot.data.categories).toHaveLength(1);
  });
});

describe('exportDataToFile', () => {
  beforeEach(() => {
    mockFileWrite.mockClear();
    mockShareAsync.mockClear();
    capturedFileArgs = [];
    mockCacheEntries.length = 0;
  });

  const snapshot = {
    version: 1 as const,
    exportedAt: '2026-08-21T00:00:00.000Z',
    data: {
      wallets: [],
      categories: [],
      transactions: [],
      budgets: [],
      goals: [],
      goalAllocations: [],
      bills: [],
      billPayments: [],
      tasks: [],
      taskCompletions: [],
      appSettings: { id: 'singleton', theme: 'system' as const, remindersEnabled: true, onboardingCompleted: true },
    },
  };

  it('writes the snapshot as JSON to a file under the cache directory and shares it', async () => {
    await exportDataToFile(snapshot);

    // The backup is plaintext financial data and only exists to be handed to
    // the share sheet; the cache directory lets the OS reclaim it, whereas the
    // document directory would keep every export forever.
    expect(capturedFileArgs[0]).toBe('file:///mock/cache/');
    expect(mockFileWrite).toHaveBeenCalledTimes(1);
    expect(JSON.parse(mockFileWrite.mock.calls[0][0]).version).toBe(1);
    expect(mockShareAsync).toHaveBeenCalledWith('file:///mock/appx-backup.json');
  });

  it('clears out stale exports before writing a new one', async () => {
    // Each export is plaintext financial data left in the cache; without this
    // they pile up until the OS happens to reclaim them.
    const stale = { name: `appx-backup-${Date.now() - 2 * 60 * 60 * 1000}.json`, delete: jest.fn() };
    mockCacheEntries.push(stale);

    await exportDataToFile(snapshot);

    expect(stale.delete).toHaveBeenCalledTimes(1);
  });

  it('announces the share sheet, so coming back from it does not lock the app', async () => {
    consumeRelockSuppression();

    await exportDataToFile(snapshot);

    expect(consumeRelockSuppression()).toBe(true);
  });
});

describe('buildExportSnapshot and the device-local backup settings', () => {
  function setup() {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    runMigrations(db);
    return db;
  }

  it('leaves the granted backup folder out of the snapshot', async () => {
    // The SAF grant belongs to one install on one device. Carrying it into a
    // file the user hands around would export a path that means nothing
    // anywhere else and says where they keep their finances.
    const db = setup();
    await createAppSettingsRepository(db).update({
      autoBackupUri: 'content://com.android.externalstorage.documents/tree/primary%3ADownload',
      lastBackupAt: new Date(2026, 8, 1, 8, 30),
    });

    const snapshot = await buildExportSnapshot(db);

    expect(snapshot.data.appSettings).not.toHaveProperty('autoBackupUri');
    expect(snapshot.data.appSettings).not.toHaveProperty('lastBackupAt');
    expect(snapshot.data.appSettings.theme).toBe('system');
  });

  it('leaves the app lock settings out of the snapshot', async () => {
    // They describe this phone's lock, not the user's data. Carried into a file
    // that gets passed around, they would switch the lock on or off somewhere
    // that has no PIN to go with it.
    const db = setup();
    await createAppSettingsRepository(db).update({
      appLockEnabled: true,
      appLockTimeoutSeconds: 300,
      screenPrivacyEnabled: true,
    });

    const snapshot = await buildExportSnapshot(db);

    expect(snapshot.data.appSettings).not.toHaveProperty('appLockEnabled');
    expect(snapshot.data.appSettings).not.toHaveProperty('appLockTimeoutSeconds');
    expect(snapshot.data.appSettings).not.toHaveProperty('screenPrivacyEnabled');
  });
});
