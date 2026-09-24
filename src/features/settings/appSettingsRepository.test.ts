import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { runMigrations } from '../../db/migrations';
import { createAppSettingsRepository } from './appSettingsRepository';

describe('appSettingsRepository', () => {
  function setup() {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    runMigrations(db);
    return createAppSettingsRepository(db);
  }

  it('returns defaults and creates the row on first get', async () => {
    const repo = setup();

    const settings = await repo.get();

    expect(settings.theme).toBe('system');
    expect(settings.remindersEnabled).toBe(true);
  });

  it('returns the same row on a second get, unchanged', async () => {
    const repo = setup();
    await repo.get();

    const second = await repo.get();

    expect(second.theme).toBe('system');
  });

  it('updates the theme', async () => {
    const repo = setup();
    await repo.get();

    await repo.update({ theme: 'dark' });

    expect((await repo.get()).theme).toBe('dark');
  });

  it('updates remindersEnabled independently of theme', async () => {
    const repo = setup();
    await repo.get();

    await repo.update({ remindersEnabled: false });

    const settings = await repo.get();
    expect(settings.remindersEnabled).toBe(false);
    expect(settings.theme).toBe('system');
  });

  it('creates the row with the given values when updating before any get', async () => {
    const repo = setup();

    await repo.update({ theme: 'light' });

    const settings = await repo.get();
    expect(settings.theme).toBe('light');
    expect(settings.remindersEnabled).toBe(true);
  });

  it('starts with onboarding not yet completed', async () => {
    const repo = setup();

    expect((await repo.get()).onboardingCompleted).toBe(false);
  });

  it('marks onboarding completed without disturbing the other settings', async () => {
    const repo = setup();
    await repo.update({ theme: 'dark', remindersEnabled: false });

    await repo.update({ onboardingCompleted: true });

    const settings = await repo.get();
    expect(settings.onboardingCompleted).toBe(true);
    expect(settings.theme).toBe('dark');
    expect(settings.remindersEnabled).toBe(false);
  });

  it('starts with no backup folder chosen and no backup ever taken', async () => {
    const repo = setup();

    const settings = await repo.get();

    expect(settings.autoBackupUri).toBeNull();
    expect(settings.lastBackupAt).toBeNull();
  });

  it('remembers the granted backup folder', async () => {
    const repo = setup();
    const uri = 'content://com.android.externalstorage.documents/tree/primary%3ADownload';

    await repo.update({ autoBackupUri: uri });

    expect((await repo.get()).autoBackupUri).toBe(uri);
  });

  it('records when the last backup ran', async () => {
    const repo = setup();
    const ranAt = new Date('2026-09-01T08:30:00.000Z');

    await repo.update({ lastBackupAt: ranAt });

    expect((await repo.get()).lastBackupAt).toEqual(ranAt);
  });

  it('forgets the folder when auto-backup is switched off', async () => {
    const repo = setup();
    await repo.update({ autoBackupUri: 'content://example/tree/x', lastBackupAt: new Date() });

    await repo.update({ autoBackupUri: null, lastBackupAt: null });

    const settings = await repo.get();
    expect(settings.autoBackupUri).toBeNull();
    expect(settings.lastBackupAt).toBeNull();
  });
});

describe('the app lock settings', () => {
  function setup() {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    runMigrations(db);
    return { sqlite, db };
  }

  it('starts with the lock and the screen privacy switch off, and a one-minute timeout', async () => {
    const { db } = setup();

    const settings = await createAppSettingsRepository(db).get();

    expect(settings.appLockEnabled).toBe(false);
    expect(settings.appLockTimeoutSeconds).toBe(60);
    expect(settings.screenPrivacyEnabled).toBe(false);
  });

  it('stores and returns each of them', async () => {
    const { db } = setup();
    const repo = createAppSettingsRepository(db);

    await repo.update({ appLockEnabled: true, appLockTimeoutSeconds: 300, screenPrivacyEnabled: true });

    expect(await repo.get()).toMatchObject({
      appLockEnabled: true,
      appLockTimeoutSeconds: 300,
      screenPrivacyEnabled: true,
    });
  });

  it('adds the columns to a database that already had an app_settings table', async () => {
    // An install that predates the app lock: the CREATE TABLE is skipped because
    // the table exists, so only COLUMN_ADDITIONS can bring the columns in.
    const sqlite = new Database(':memory:');
    sqlite.exec(`CREATE TABLE app_settings (
      id TEXT PRIMARY KEY,
      theme TEXT NOT NULL,
      reminders_enabled INTEGER NOT NULL,
      onboarding_completed INTEGER NOT NULL DEFAULT 0,
      auto_backup_uri TEXT,
      last_backup_at INTEGER
    )`);
    sqlite.exec(`INSERT INTO app_settings (id, theme, reminders_enabled) VALUES ('singleton', 'dark', 1)`);
    const db = drizzle(sqlite);

    runMigrations(db);
    runMigrations(db); // a second launch must not throw on the now-present columns

    expect(await createAppSettingsRepository(db).get()).toMatchObject({
      theme: 'dark',
      appLockEnabled: false,
      appLockTimeoutSeconds: 60,
      screenPrivacyEnabled: false,
    });
  });
});
