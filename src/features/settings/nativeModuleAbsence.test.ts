// Simulates running against a dev client (or any build) that does not carry
// these native modules yet: requiring them throws exactly as the device does.
jest.mock('expo-document-picker', () => {
  throw new Error("Cannot find native module 'ExpoDocumentPicker'");
});
jest.mock('expo-file-system', () => {
  throw new Error("Cannot find native module 'ExpoFileSystem'");
});
jest.mock('expo-sharing', () => {
  throw new Error("Cannot find native module 'ExpoSharing'");
});

jest.mock('expo-notifications', () => ({
  requestPermissionsAsync: jest.fn(() => Promise.resolve()),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve()),
  scheduleNotificationAsync: jest.fn(() => Promise.resolve('notif')),
  cancelScheduledNotificationAsync: jest.fn(() => Promise.resolve()),
  SchedulableTriggerInputTypes: { DATE: 'date' },
  AndroidImportance: { MAX: 5 },
}));

let mockUuidCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `uuid-${++mockUuidCounter}`),
}));

import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { runMigrations } from '../../db/migrations';
import { wallets } from '../../db/schema';
import { buildExportSnapshot } from './exportData';
import { parseImportSnapshot, replaceAllData } from './importData';

function emptySnapshot() {
  return {
    version: 1 as const,
    exportedAt: '2026-08-27T00:00:00.000Z',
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
      appSettings: {
        id: 'singleton',
        theme: 'system' as const,
        remindersEnabled: true,
        onboardingCompleted: true,
      },
    },
  };
}

describe('settings data features when their native modules are absent', () => {
  function setup() {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    runMigrations(db);
    return db;
  }

  it('loads the modules at all, so importing them cannot take a screen down', () => {
    // The Settings screen pulls both of these in. If a missing native module
    // could break evaluation, the whole screen would fail to mount — theme,
    // reminders and every navigation link with it — over one optional feature.
    expect(typeof parseImportSnapshot).toBe('function');
    expect(typeof buildExportSnapshot).toBe('function');
  });

  it('still parses a backup file', () => {
    const raw = JSON.parse(JSON.stringify(emptySnapshot()));

    expect(parseImportSnapshot(raw).version).toBe(1);
  });

  it('still reads the database for an export', async () => {
    const db = setup();

    const snapshot = await buildExportSnapshot(db);

    expect(snapshot.version).toBe(1);
    expect(snapshot.data.wallets).toEqual([]);
  });

  it('still writes an imported snapshot to the database', async () => {
    const db = setup();

    await replaceAllData(db, emptySnapshot());

    expect(db.select().from(wallets).all()).toEqual([]);
  });
});
