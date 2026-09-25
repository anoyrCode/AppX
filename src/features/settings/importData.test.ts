let mockPickerResult: unknown = { canceled: true, assets: null };
const mockGetDocumentAsync = jest.fn((..._args: unknown[]) => Promise.resolve(mockPickerResult));
let mockFileTextResult = '';

jest.mock('expo-document-picker', () => ({
  getDocumentAsync: (...args: unknown[]) => mockGetDocumentAsync(...args),
}));
jest.mock('expo-file-system', () => ({
  File: class {
    uri: string;
    constructor(uri: string) {
      this.uri = uri;
    }
    textSync() {
      return mockFileTextResult;
    }
  },
}));

let mockNotificationCounter = 0;
const mockScheduleNotificationAsync = jest.fn((..._args: unknown[]) =>
  Promise.resolve(`notif-${++mockNotificationCounter}`)
);
const mockCancelScheduledNotificationAsync = jest.fn((..._args: unknown[]) => Promise.resolve());
jest.mock('expo-notifications', () => ({
  requestPermissionsAsync: jest.fn(() => Promise.resolve()),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve()),
  scheduleNotificationAsync: (...args: unknown[]) => mockScheduleNotificationAsync(...args),
  cancelScheduledNotificationAsync: (...args: unknown[]) => mockCancelScheduledNotificationAsync(...args),
  SchedulableTriggerInputTypes: { DATE: 'date' },
  AndroidImportance: { MAX: 5 },
}));

import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { runMigrations } from '../../db/migrations';
import { bills, categories, tasks, transactions, wallets } from '../../db/schema';
import { createWalletRepository } from '../wallet/walletRepository';
import { createAppSettingsRepository } from './appSettingsRepository';
import { subscribeToAppSettings } from './appSettingsEvents';
import { parseImportSnapshot, pickAndImportFile, replaceAllData } from './importData';
import { consumeRelockSuppression } from '../security/appLockGuard';
import type { ExportSnapshot } from './exportData';

function baseSnapshot(overrides: Partial<ExportSnapshot['data']> = {}): ExportSnapshot {
  return {
    version: 1,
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
      appSettings: { id: 'singleton', theme: 'system', remindersEnabled: true, onboardingCompleted: true },
      ...overrides,
    },
  };
}

describe('parseImportSnapshot', () => {
  it('accepts a well-formed snapshot and revives date fields', () => {
    const raw = JSON.parse(
      JSON.stringify(
        baseSnapshot({
          wallets: [{ id: 'w1', name: 'Cash', type: 'cash', initialBalance: 0, createdAt: new Date(2026, 0, 1) }],
        })
      )
    );

    const result = parseImportSnapshot(raw);

    expect(result.data.wallets[0].createdAt).toBeInstanceOf(Date);
    expect(result.data.wallets[0].createdAt.getFullYear()).toBe(2026);
  });

  it('rejects a file with the wrong version', () => {
    const raw = { version: 2, exportedAt: '', data: {} };

    expect(() => parseImportSnapshot(raw)).toThrow(/versi/i);
  });

  it('rejects a file missing a required table', () => {
    const raw = { version: 1, exportedAt: '', data: { wallets: [] } };

    expect(() => parseImportSnapshot(raw)).toThrow(/format/i);
  });
});

describe('replaceAllData', () => {
  function setup() {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    runMigrations(db);
    return db;
  }

  it('clears existing rows and inserts the snapshot, preserving original ids', async () => {
    const db = setup();
    await createWalletRepository(db).create({ name: 'Old Wallet', type: 'cash', initialBalance: 0 });

    const snapshot = baseSnapshot({
      wallets: [
        { id: 'w-imported', name: 'Imported Wallet', type: 'bank', initialBalance: 500000, createdAt: new Date() },
      ],
    });

    await replaceAllData(db, snapshot);

    const rows = db.select().from(wallets).all();
    expect(rows).toHaveLength(1);
    expect(rows[0].id).toBe('w-imported');
    expect(rows[0].name).toBe('Imported Wallet');
  });

  it('preserves foreign key relationships (a transaction still points at its imported wallet/category)', async () => {
    const db = setup();
    const snapshot = baseSnapshot({
      wallets: [{ id: 'w1', name: 'Cash', type: 'cash', initialBalance: 0, createdAt: new Date() }],
      categories: [{ id: 'c1', name: 'Food', icon: 'restaurant', color: '#000', type: 'expense', createdAt: new Date() }],
      transactions: [
        {
          id: 't1',
          walletId: 'w1',
          categoryId: 'c1',
          type: 'expense',
          amount: 20000,
          note: null,
          occurredAt: new Date(),
          createdAt: new Date(),
        },
      ],
    });

    await replaceAllData(db, snapshot);

    const rows = db.select().from(transactions).all();
    expect(rows[0].walletId).toBe('w1');
    expect(rows[0].categoryId).toBe('c1');
    // Would throw a foreign key error on insert if wallets/categories weren't
    // written before transactions — better-sqlite3 (this test's driver)
    // enforces FKs.
    expect(db.select().from(categories).all()).toHaveLength(1);
  });

  it('reschedules reminders for imported bills/tasks that are still active', async () => {
    const db = setup();
    const snapshot = baseSnapshot({
      bills: [
        {
          id: 'b1',
          name: 'Listrik',
          amount: 100000,
          dueDate: new Date(2026, 8, 1),
          recurrence: 'once',
          recurrenceEndDate: null,
          maxPayments: null,
          notificationId: 'stale-notification-id-from-old-device',
          createdAt: new Date(),
        },
      ],
    });

    await replaceAllData(db, snapshot);

    expect(mockScheduleNotificationAsync).toHaveBeenCalledTimes(1);
  });

  it('keeps the original data untouched when the snapshot fails partway through insert', async () => {
    const db = setup();
    await createWalletRepository(db).create({ name: 'Dompet Asli', type: 'cash', initialBalance: 1_000_000 });
    expect(db.select().from(wallets).all()).toHaveLength(1);

    // Every required table key is present, so parseImportSnapshot accepts it —
    // but the wallet row's shape doesn't match the schema, so the insert
    // inside replaceAllData throws partway through.
    const malformed = {
      version: 1,
      exportedAt: '2026-08-21T00:00:00.000Z',
      data: {
        wallets: [{ totally: 'wrong', shape: true }],
        categories: [],
        transactions: [],
        budgets: [],
        goals: [],
        goalAllocations: [],
        bills: [],
        billPayments: [],
        tasks: [],
        taskCompletions: [],
        appSettings: { id: 'singleton', theme: 'system', remindersEnabled: true, onboardingCompleted: true },
      },
    };
    const snapshot = parseImportSnapshot(malformed as never);

    await expect(replaceAllData(db, snapshot)).rejects.toThrow();

    // A failed import must not destroy the user's existing data.
    expect(db.select().from(wallets).all()).toHaveLength(1);
  });

  it('announces the settings change so the cached theme is not left stale', async () => {
    const db = setup();
    const seen: string[] = [];
    const unsubscribe = subscribeToAppSettings(() => seen.push('changed'));

    try {
      await replaceAllData(db, baseSnapshot());
    } finally {
      unsubscribe();
    }

    expect(seen).toHaveLength(1);
  });

  it('accepts a backup written before onboarding_completed existed', async () => {
    const db = setup();
    // Backups exported by an older build have no onboardingCompleted field.
    // The column is NOT NULL, so the insert must fall back to its DB default
    // rather than rejecting the whole restore.
    const legacy = {
      version: 1,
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
        appSettings: { id: 'singleton', theme: 'dark', remindersEnabled: false },
      },
    };

    await replaceAllData(db, parseImportSnapshot(legacy as never));

    const settings = await createAppSettingsRepository(db).get();
    expect(settings.theme).toBe('dark');
    expect(settings.remindersEnabled).toBe(false);
    expect(settings.onboardingCompleted).toBe(false);
  });
});

describe("replaceAllData and this device's reminders", () => {
  function setup() {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    runMigrations(db);
    return db;
  }

  /** A bill and a task already on this phone, each with a reminder the OS is holding. */
  function seedScheduledReminders(db: ReturnType<typeof setup>) {
    db.insert(bills)
      .values({
        id: 'old-bill',
        name: 'Tagihan lama',
        amount: 50000,
        dueDate: new Date(2099, 0, 10),
        recurrence: 'once',
        recurrenceEndDate: null,
        maxPayments: null,
        notificationId: 'device-bill-reminder',
        createdAt: new Date(),
      })
      .run();
    db.insert(tasks)
      .values({
        id: 'old-task',
        title: 'Tugas lama',
        dueDate: new Date(2099, 0, 10),
        priority: 'low',
        recurrence: 'once',
        recurrenceEndDate: null,
        maxOccurrences: null,
        notificationId: 'device-task-reminder',
        createdAt: new Date(),
      })
      .run();
  }

  const activeImportedBill = {
    id: 'b1',
    name: 'Listrik',
    amount: 100000,
    dueDate: new Date(2099, 0, 1),
    recurrence: 'once' as const,
    recurrenceEndDate: null,
    maxPayments: null,
    notificationId: 'id-from-the-exporting-phone',
    createdAt: new Date(),
  };

  beforeEach(() => {
    mockScheduleNotificationAsync.mockClear();
    mockCancelScheduledNotificationAsync.mockClear();
  });

  it('cancels the reminders of the bills and tasks it replaces', async () => {
    // Their rows, and with them the only record of these ids, are deleted by
    // the import. Left scheduled, they go off for bills that no longer exist,
    // and nothing can ever cancel them.
    const db = setup();
    seedScheduledReminders(db);

    await replaceAllData(db, baseSnapshot());

    const cancelled = mockCancelScheduledNotificationAsync.mock.calls.map(([id]) => id);
    expect(cancelled).toEqual(
      expect.arrayContaining(['device-bill-reminder', 'device-task-reminder'])
    );
  });

  it("leaves this device's reminders alone when the import fails", async () => {
    const db = setup();
    seedScheduledReminders(db);
    const malformed = baseSnapshot({ wallets: [{ totally: 'wrong' }] as never });

    await expect(replaceAllData(db, malformed)).rejects.toThrow();

    expect(mockCancelScheduledNotificationAsync).not.toHaveBeenCalled();
  });

  it('schedules nothing when the imported settings have reminders switched off', async () => {
    const db = setup();
    const snapshot = baseSnapshot({
      bills: [activeImportedBill],
      appSettings: { id: 'singleton', theme: 'system', remindersEnabled: false, onboardingCompleted: true },
    });

    await replaceAllData(db, snapshot);

    expect(mockScheduleNotificationAsync).not.toHaveBeenCalled();
    // The imported id belongs to the other phone; keeping it would have a
    // later cancel aim at a reminder that was never set here.
    expect(db.select().from(bills).all()[0].notificationId).toBeNull();
  });
});

describe('pickAndImportFile', () => {
  beforeEach(() => {
    mockGetDocumentAsync.mockClear();
    mockPickerResult = { canceled: true, assets: null };
  });

  it('returns null without touching the database when the user cancels the picker', async () => {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    runMigrations(db);

    const result = await pickAndImportFile(db);

    expect(result).toBeNull();
  });

  it('imports the picked file', async () => {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    runMigrations(db);
    mockPickerResult = { canceled: false, assets: [{ uri: 'file:///picked.json', name: 'picked.json' }] };
    mockFileTextResult = JSON.stringify(
      baseSnapshot({
        wallets: [{ id: 'w1', name: 'Imported', type: 'cash', initialBalance: 0, createdAt: new Date() }],
      })
    );

    const result = await pickAndImportFile(db);

    expect(result).toEqual({ imported: true });
    expect(db.select().from(wallets).all()).toHaveLength(1);
  });

  it('announces the document picker, so coming back from it does not lock the app', async () => {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    runMigrations(db);
    consumeRelockSuppression();

    await pickAndImportFile(db);

    expect(consumeRelockSuppression()).toBe(true);
  });
});

describe('replaceAllData and the backup settings of this device', () => {
  function setup() {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    runMigrations(db);
    return db;
  }

  it('keeps the folder this device already granted', async () => {
    // Restoring a backup is not a reason to silently switch auto-backup off:
    // the grant belongs to this install, not to the file being imported.
    const db = setup();
    const repo = createAppSettingsRepository(db);
    const folder = 'content://com.android.externalstorage.documents/tree/primary%3ADownload';
    await repo.update({ autoBackupUri: folder, lastBackupAt: new Date(2026, 8, 1, 8, 30) });

    await replaceAllData(db, baseSnapshot());

    const settings = await repo.get();
    expect(settings.autoBackupUri).toBe(folder);
    expect(settings.lastBackupAt).toEqual(new Date(2026, 8, 1, 8, 30));
  });

  it('still applies the imported settings that are not device-local', async () => {
    const db = setup();
    const repo = createAppSettingsRepository(db);
    await repo.update({ autoBackupUri: 'content://example/tree/x' });

    await replaceAllData(db, baseSnapshot({
      appSettings: { id: 'singleton', theme: 'dark', remindersEnabled: false, onboardingCompleted: true },
    }));

    const settings = await repo.get();
    expect(settings.theme).toBe('dark');
    expect(settings.remindersEnabled).toBe(false);
    expect(settings.autoBackupUri).toBe('content://example/tree/x');
  });

  it('leaves auto-backup off when this device never chose a folder', async () => {
    const db = setup();

    await replaceAllData(db, baseSnapshot());

    expect((await createAppSettingsRepository(db).get()).autoBackupUri).toBeNull();
  });

  it("keeps this device's app lock settings, and never adopts the file's", async () => {
    // A backup from another phone must not switch this phone's lock off (the PIN
    // lives here, not in the file), nor turn it on where there is no PIN.
    const db = setup();
    await createAppSettingsRepository(db).update({
      appLockEnabled: true,
      appLockTimeoutSeconds: 300,
      screenPrivacyEnabled: true,
    });
    const snapshot = baseSnapshot();
    // Even a file that carries them (hand-edited, or from some other build) is ignored.
    Object.assign(snapshot.data.appSettings, {
      appLockEnabled: false,
      appLockTimeoutSeconds: 0,
      screenPrivacyEnabled: false,
    });

    await replaceAllData(db, snapshot);

    expect(await createAppSettingsRepository(db).get()).toMatchObject({
      appLockEnabled: true,
      appLockTimeoutSeconds: 300,
      screenPrivacyEnabled: true,
    });
  });

  it('leaves the lock off on a device that never turned it on', async () => {
    const db = setup();

    await replaceAllData(db, baseSnapshot());

    expect(await createAppSettingsRepository(db).get()).toMatchObject({
      appLockEnabled: false,
      appLockTimeoutSeconds: 60,
      screenPrivacyEnabled: false,
    });
  });
});
