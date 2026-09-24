// Simulates a build that carries none of these native modules: requiring one
// throws exactly as the device does. Every module a screen pulls in during
// evaluation must survive that, or the screen fails to mount as a whole and
// takes unrelated features down with it.
// Written out one by one: jest.mock's factory has to be an inline function,
// so a shared helper that returns one is rejected by the transform.
jest.mock('expo-document-picker', () => {
  throw new Error("Cannot find native module 'ExpoDocumentPicker'");
});
jest.mock('expo-file-system', () => {
  throw new Error("Cannot find native module 'ExpoFileSystem'");
});
jest.mock('expo-file-system/legacy', () => {
  throw new Error("Cannot find native module 'ExpoFileSystem'");
});
jest.mock('expo-sharing', () => {
  throw new Error("Cannot find native module 'ExpoSharing'");
});
jest.mock('expo-notifications', () => {
  throw new Error("Cannot find native module 'ExpoNotifications'");
});
jest.mock('expo-print', () => {
  throw new Error("Cannot find native module 'ExpoPrint'");
});
jest.mock('expo-local-authentication', () => {
  throw new Error("Cannot find native module 'ExpoLocalAuthentication'");
});
jest.mock('expo-screen-capture', () => {
  throw new Error("Cannot find native module 'ExpoScreenCapture'");
});

let mockUuidCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `uuid-${++mockUuidCounter}`),
}));

import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { runMigrations } from '../../db/migrations';
import { wallets } from '../../db/schema';
import { generateReportPdf } from '../reports/generateReportPdf';
import { cancelBillReminder, scheduleBillReminder } from '../bill/billNotifications';
import { deviceHasScreenLock, verifyDeviceOwner } from '../security/deviceAuth';
import { applyScreenPrivacy } from '../security/screenPrivacy';
import { runAutoBackupIfDue } from './autoBackup';
import { pruneStaleExports } from './exportCache';
import { buildExportSnapshot } from './exportData';
import { createAppSettingsRepository } from './appSettingsRepository';
import { parseImportSnapshot, replaceAllData } from './importData';
import { cancelAllReminders, rescheduleAllReminders, remindersAreEnabled } from './reminderSync';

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

function setup() {
  const sqlite = new Database(':memory:');
  const db = drizzle(sqlite);
  runMigrations(db);
  return db;
}

describe('screens whose native modules are absent', () => {
  it('loads every module the Settings screen pulls in', () => {
    // Settings reaches expo-document-picker, expo-file-system and expo-sharing
    // through export/import, and expo-notifications through the reminder sync.
    // A throw from any of them used to stop the screen mounting at all, so
    // theme, the reminder switch and all six navigation links went with it.
    expect(typeof parseImportSnapshot).toBe('function');
    expect(typeof buildExportSnapshot).toBe('function');
    expect(typeof rescheduleAllReminders).toBe('function');
    expect(typeof cancelAllReminders).toBe('function');
    expect(typeof scheduleBillReminder).toBe('function');
    expect(typeof cancelBillReminder).toBe('function');
    expect(typeof runAutoBackupIfDue).toBe('function');
  });

  it('loads the report generator the Reports screen pulls in', () => {
    expect(typeof generateReportPdf).toBe('function');
  });

  it('still parses a backup file', () => {
    expect(parseImportSnapshot(JSON.parse(JSON.stringify(emptySnapshot()))).version).toBe(1);
  });

  it('still reads the database for an export', async () => {
    const snapshot = await buildExportSnapshot(setup());

    expect(snapshot.version).toBe(1);
    expect(snapshot.data.wallets).toEqual([]);
  });

  it('still writes an imported snapshot to the database', async () => {
    const db = setup();

    await replaceAllData(db, emptySnapshot());

    expect(db.select().from(wallets).all()).toEqual([]);
  });

  it('still reads the reminder preference, which is only a database lookup', async () => {
    expect(await remindersAreEnabled(setup())).toBe(true);
  });
});

describe('auto-backup on a build without Storage Access Framework', () => {
  it('reports the failure and carries on rather than taking the launch down', async () => {
    // runAutoBackupIfDue is called as a fire-and-forget effect at app launch:
    // an unhandled rejection there would surface as a crash on a device whose
    // build simply predates the module.
    const db = setup();
    await createAppSettingsRepository(db).update({ autoBackupUri: 'content://example/tree/x' });
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});

    await expect(runAutoBackupIfDue(db, new Date(2026, 8, 1, 8, 30))).resolves.toBe(false);
    expect(consoleError).toHaveBeenCalled();

    consoleError.mockRestore();
  });
});

describe('the app lock and the export cleanup on a build without their native modules', () => {
  // Each of these asserts that console.error ran as well as that nothing threw:
  // that is what proves the missing module really was hit and handled, rather
  // than the function happening to return the same value with or without it.
  let errorSpy: jest.SpyInstance;
  beforeEach(() => {
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    errorSpy.mockRestore();
  });

  it('reports that there is no usable screen lock, rather than throwing', async () => {
    await expect(deviceHasScreenLock()).resolves.toBe(false);
    expect(errorSpy).toHaveBeenCalled();
  });

  it('cannot verify the owner, rather than throwing', async () => {
    await expect(verifyDeviceOwner('Verifikasi')).resolves.toBe(false);
    expect(errorSpy).toHaveBeenCalled();
  });

  it('carries on without the screen privacy block, rather than throwing', async () => {
    await expect(applyScreenPrivacy(true)).resolves.toBeUndefined();
    expect(errorSpy).toHaveBeenCalled();
  });

  it('does not so much as load the screen-capture module while the setting is off', async () => {
    // The module here throws the moment it is required, so a console.error would
    // mean it was touched. It runs on every launch with the setting off for nearly
    // everyone; on Android 14+ that module registers a screen-capture callback as
    // soon as it is first used, which is exactly what crashed startup once.
    await expect(applyScreenPrivacy(false)).resolves.toBeUndefined();
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('cleans up nothing, rather than throwing, when the file system module is missing', () => {
    // Runs from the app shell on every launch, so it must not be able to take the
    // app down with it.
    expect(pruneStaleExports()).toBe(0);
    expect(errorSpy).toHaveBeenCalled();
  });
});
