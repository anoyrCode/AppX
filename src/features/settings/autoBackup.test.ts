const mockSaf = {
  requestDirectoryPermissionsAsync: jest.fn((..._args: unknown[]) => Promise.resolve({ granted: false, directoryUri: '' })),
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
import { runMigrations } from '../../db/migrations';
import { wallets } from '../../db/schema';
import { createAppSettingsRepository } from './appSettingsRepository';
import {
  backupFileName,
  disableAutoBackup,
  enableAutoBackup,
  runAutoBackupIfDue,
  selectBackupsToDelete,
  shouldRunAutoBackup,
} from './autoBackup';
import { consumeRelockSuppression } from '../security/appLockGuard';

const URI = 'content://com.android.externalstorage.documents/tree/primary%3ABackup';

/** What SAF's readDirectoryAsync actually hands back: an encoded document URI. */
function safUri(name: string) {
  return `content://com.android.externalstorage.documents/tree/primary%3ADownload/document/primary%3ADownload%2F${encodeURIComponent(name)}`;
}

describe('shouldRunAutoBackup', () => {
  it('declines when no folder has been chosen', () => {
    // The whole feature is off until the user grants a directory: there is
    // nowhere to write, so being overdue is irrelevant.
    expect(
      shouldRunAutoBackup({ autoBackupUri: null, lastBackupAt: null }, new Date('2026-09-01T08:00:00Z')),
    ).toBe(false);
  });

  it('runs the first backup as soon as a folder exists', () => {
    expect(
      shouldRunAutoBackup({ autoBackupUri: URI, lastBackupAt: null }, new Date('2026-09-01T08:00:00Z')),
    ).toBe(true);
  });

  it('declines when the last backup is under a day old', () => {
    expect(
      shouldRunAutoBackup(
        { autoBackupUri: URI, lastBackupAt: new Date('2026-09-01T00:00:00Z') },
        new Date('2026-09-01T23:59:00Z'),
      ),
    ).toBe(false);
  });

  it('runs once the last backup is a full day old', () => {
    expect(
      shouldRunAutoBackup(
        { autoBackupUri: URI, lastBackupAt: new Date('2026-09-01T00:00:00Z') },
        new Date('2026-09-02T00:00:00Z'),
      ),
    ).toBe(true);
  });

  it('runs when the clock has moved backwards since the last backup', () => {
    // A device whose clock was wrong and got corrected would otherwise have a
    // lastBackupAt in the future and never back up again.
    expect(
      shouldRunAutoBackup(
        { autoBackupUri: URI, lastBackupAt: new Date('2027-01-01T00:00:00Z') },
        new Date('2026-09-01T00:00:00Z'),
      ),
    ).toBe(true);
  });
});

describe('backupFileName', () => {
  // Dates are built from local parts, not an ISO string: the user reads these
  // names in their own file manager, so the stamp is local time — and asserting
  // it that way keeps the test independent of the machine's timezone.
  it('names the file after the moment it was taken, so the folder sorts by age', () => {
    expect(backupFileName(new Date(2026, 8, 1, 8, 30))).toBe('appx-backup-2026-09-01-0830.json');
  });

  it('pads single-digit parts so lexical order matches chronological order', () => {
    const january = backupFileName(new Date(2026, 0, 2, 3, 4));
    const october = backupFileName(new Date(2026, 9, 2, 3, 4));

    expect(january).toBe('appx-backup-2026-01-02-0304.json');
    expect([october, january].sort()).toEqual([january, october]);
  });
});

describe('selectBackupsToDelete', () => {
  it('keeps everything while the folder holds fewer than the limit', () => {
    const uris = [safUri('appx-backup-2026-09-01-0800.json'), safUri('appx-backup-2026-09-02-0800.json')];

    expect(selectBackupsToDelete(uris, 3)).toEqual([]);
  });

  it('keeps everything when the folder holds exactly the limit', () => {
    const uris = [
      safUri('appx-backup-2026-09-01-0800.json'),
      safUri('appx-backup-2026-09-02-0800.json'),
      safUri('appx-backup-2026-09-03-0800.json'),
    ];

    expect(selectBackupsToDelete(uris, 3)).toEqual([]);
  });

  it('drops the oldest once the folder is over the limit', () => {
    const oldest = safUri('appx-backup-2026-09-01-0800.json');
    const uris = [
      safUri('appx-backup-2026-09-03-0800.json'),
      oldest,
      safUri('appx-backup-2026-09-04-0800.json'),
      safUri('appx-backup-2026-09-02-0800.json'),
    ];

    expect(selectBackupsToDelete(uris, 3)).toEqual([oldest]);
  });

  it('never touches files it did not write', () => {
    // The user points this at a real folder of their own — Downloads is full of
    // things that are none of our business, and deleting one would be
    // unforgivable for a feature the user enabled to feel safer.
    const uris = [
      safUri('tax-return-2025.pdf'),
      safUri('appx-backup-2026-09-01-0800.json'),
      safUri('appx-backup-2026-09-02-0800.json'),
      safUri('holiday.jpg'),
      safUri('appx-backup-2026-09-03-0800.json'),
      safUri('appx-backup-2026-09-04-0800.json'),
    ];

    expect(selectBackupsToDelete(uris, 3)).toEqual([safUri('appx-backup-2026-09-01-0800.json')]);
  });

  it('drops several at once when the folder is well over the limit', () => {
    const uris = [
      safUri('appx-backup-2026-09-01-0800.json'),
      safUri('appx-backup-2026-09-02-0800.json'),
      safUri('appx-backup-2026-09-03-0800.json'),
      safUri('appx-backup-2026-09-04-0800.json'),
      safUri('appx-backup-2026-09-05-0800.json'),
    ];

    expect(selectBackupsToDelete(uris, 3)).toEqual([
      safUri('appx-backup-2026-09-01-0800.json'),
      safUri('appx-backup-2026-09-02-0800.json'),
    ]);
  });
});

describe('selectBackupsToDelete with a name it cannot decode', () => {
  it('still rotates, ignoring the file it could not read', () => {
    // A stray percent sign is not valid encoding and makes decodeURIComponent
    // throw. Letting that escape would abort the prune for good: backups would
    // keep piling up in the user's folder with nothing reporting why.
    const undecodable =
      'content://com.android.externalstorage.documents/tree/primary%3ADownload/document/primary%3ADownload%2Fbroken%ZZ.pdf';
    const oldest = safUri('appx-backup-2026-09-01-0800.json');
    const uris = [
      undecodable,
      oldest,
      safUri('appx-backup-2026-09-02-0800.json'),
      safUri('appx-backup-2026-09-03-0800.json'),
      safUri('appx-backup-2026-09-04-0800.json'),
    ];

    expect(selectBackupsToDelete(uris, 3)).toEqual([oldest]);
  });
});

describe('runAutoBackupIfDue', () => {
  const FOLDER = 'content://com.android.externalstorage.documents/tree/primary%3ADownload';
  const NOW = new Date(2026, 8, 1, 8, 30);

  function setup() {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    runMigrations(db);
    return db;
  }

  let consoleError: ReturnType<typeof jest.spyOn>;

  beforeEach(() => {
    jest.clearAllMocks();
    // Silenced so a deliberately-failing case does not print a scary stack in
    // a passing run — and captured so the tests can assert the failure is
    // actually reported rather than swallowed.
    consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    mockSaf.readDirectoryAsync.mockResolvedValue([]);
    mockSaf.createFileAsync.mockResolvedValue('content://written/file.json');
    mockSaf.writeAsStringAsync.mockResolvedValue(undefined);
    mockSaf.deleteAsync.mockResolvedValue(undefined);
  });

  afterEach(() => {
    consoleError.mockRestore();
  });

  it('does nothing while no folder has been granted', async () => {
    const db = setup();

    expect(await runAutoBackupIfDue(db, NOW)).toBe(false);
    expect(mockSaf.createFileAsync).not.toHaveBeenCalled();
  });

  it('does nothing when the last backup is still recent', async () => {
    const db = setup();
    await createAppSettingsRepository(db).update({
      autoBackupUri: FOLDER,
      lastBackupAt: new Date(2026, 8, 1, 7, 0),
    });

    expect(await runAutoBackupIfDue(db, NOW)).toBe(false);
    expect(mockSaf.createFileAsync).not.toHaveBeenCalled();
  });

  it('writes a named backup into the granted folder when due', async () => {
    const db = setup();
    await createAppSettingsRepository(db).update({ autoBackupUri: FOLDER });

    expect(await runAutoBackupIfDue(db, NOW)).toBe(true);
    expect(mockSaf.createFileAsync).toHaveBeenCalledWith(
      FOLDER,
      'appx-backup-2026-09-01-0830.json',
      'application/json',
    );
  });

  it('writes the real database contents, not an empty shell', async () => {
    const db = setup();
    db.insert(wallets)
      .values({ id: 'w1', name: 'Dompet Utama', type: 'cash', initialBalance: 50000, createdAt: NOW })
      .run();
    await createAppSettingsRepository(db).update({ autoBackupUri: FOLDER });

    await runAutoBackupIfDue(db, NOW);

    const [, contents] = mockSaf.writeAsStringAsync.mock.calls[0] as [string, string];
    expect(JSON.parse(contents).data.wallets[0].name).toBe('Dompet Utama');
  });

  it('records the backup so the next launch does not repeat it', async () => {
    const db = setup();
    const repo = createAppSettingsRepository(db);
    await repo.update({ autoBackupUri: FOLDER });

    await runAutoBackupIfDue(db, NOW);

    expect((await repo.get()).lastBackupAt).toEqual(NOW);
  });

  it('leaves the last-backup time alone when the write fails, so it retries', async () => {
    // Recording a backup that never landed is the one unforgivable failure
    // here: the user would be told they are covered when they are not.
    const db = setup();
    const repo = createAppSettingsRepository(db);
    await repo.update({ autoBackupUri: FOLDER });
    mockSaf.writeAsStringAsync.mockRejectedValue(new Error('permission revoked'));

    expect(await runAutoBackupIfDue(db, NOW)).toBe(false);
    expect((await repo.get()).lastBackupAt).toBeNull();
    expect(consoleError).toHaveBeenCalled();
  });

  it('does not throw when the folder permission is gone', async () => {
    const db = setup();
    await createAppSettingsRepository(db).update({ autoBackupUri: FOLDER });
    mockSaf.createFileAsync.mockRejectedValue(new Error('permission revoked'));

    await expect(runAutoBackupIfDue(db, NOW)).resolves.toBe(false);
    expect(consoleError).toHaveBeenCalled();
  });

  it('deletes the oldest backup once the folder holds more than three', async () => {
    const db = setup();
    await createAppSettingsRepository(db).update({ autoBackupUri: FOLDER });
    const oldest = safUri('appx-backup-2026-08-28-0800.json');
    mockSaf.readDirectoryAsync.mockResolvedValue([
      oldest,
      safUri('appx-backup-2026-08-30-0800.json'),
      safUri('appx-backup-2026-08-31-0800.json'),
      safUri('appx-backup-2026-09-01-0830.json'),
    ]);

    await runAutoBackupIfDue(db, NOW);

    expect(mockSaf.deleteAsync).toHaveBeenCalledTimes(1);
    expect(mockSaf.deleteAsync).toHaveBeenCalledWith(oldest);
  });

  it('still counts the backup as done when pruning fails', async () => {
    // The snapshot is already safely on disk at that point; a failed cleanup
    // is untidy, not a reason to redo the backup on every single launch.
    const db = setup();
    const repo = createAppSettingsRepository(db);
    await repo.update({ autoBackupUri: FOLDER });
    mockSaf.readDirectoryAsync.mockRejectedValue(new Error('cannot list'));

    expect(await runAutoBackupIfDue(db, NOW)).toBe(true);
    expect((await repo.get()).lastBackupAt).toEqual(NOW);
    expect(consoleError).toHaveBeenCalled();
  });
});

describe('enableAutoBackup', () => {
  const FOLDER = 'content://com.android.externalstorage.documents/tree/primary%3ADownload';

  function setup() {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    runMigrations(db);
    return db;
  }

  let consoleError: ReturnType<typeof jest.spyOn>;

  beforeEach(() => {
    jest.clearAllMocks();
    consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleError.mockRestore();
  });

  it('stores the folder the user granted', async () => {
    const db = setup();
    mockSaf.requestDirectoryPermissionsAsync.mockResolvedValue({ granted: true, directoryUri: FOLDER });

    expect(await enableAutoBackup(db)).toBe(true);
    expect((await createAppSettingsRepository(db).get()).autoBackupUri).toBe(FOLDER);
  });

  it('changes nothing when the user backs out of the picker', async () => {
    const db = setup();
    mockSaf.requestDirectoryPermissionsAsync.mockResolvedValue({ granted: false, directoryUri: '' });

    expect(await enableAutoBackup(db)).toBe(false);
    expect((await createAppSettingsRepository(db).get()).autoBackupUri).toBeNull();
  });

  it('reports rather than throws when the picker itself fails', async () => {
    const db = setup();
    mockSaf.requestDirectoryPermissionsAsync.mockRejectedValue(new Error('no activity'));

    await expect(enableAutoBackup(db)).resolves.toBe(false);
    expect(consoleError).toHaveBeenCalled();
  });

  it('announces the folder picker, so coming back from it does not lock the app', async () => {
    const db = setup();
    mockSaf.requestDirectoryPermissionsAsync.mockResolvedValue({ granted: false, directoryUri: '' });
    consumeRelockSuppression();

    await enableAutoBackup(db);

    expect(consumeRelockSuppression()).toBe(true);
  });

  it('forgets both the folder and the schedule when switched off', async () => {
    // Clearing the timestamp too means re-enabling later backs up immediately
    // instead of waiting out the remainder of a day that no longer applies.
    const db = setup();
    const repo = createAppSettingsRepository(db);
    await repo.update({ autoBackupUri: FOLDER, lastBackupAt: new Date(2026, 8, 1, 8, 30) });

    await disableAutoBackup(db);

    const settings = await repo.get();
    expect(settings.autoBackupUri).toBeNull();
    expect(settings.lastBackupAt).toBeNull();
  });
});
