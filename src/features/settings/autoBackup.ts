import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';

import { suppressNextRelock } from '../security/appLockGuard';
import { createAppSettingsRepository } from './appSettingsRepository';
import { buildExportSnapshot } from './exportData';

/** One backup per day: often enough to bound the loss, rare enough to stay cheap. */
export const BACKUP_INTERVAL_MS = 24 * 60 * 60 * 1000;

/** How many backups the granted folder keeps before the oldest is dropped. */
export const KEEP_BACKUPS = 3;

export interface AutoBackupState {
  /** SAF directory the user granted, or null while the feature is off. */
  autoBackupUri: string | null;
  lastBackupAt: Date | null;
}

/** Matches only the names this module writes — see selectBackupsToDelete. */
const BACKUP_FILE_PATTERN = /^appx-backup-\d{4}-\d{2}-\d{2}-\d{4}\.json$/;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * `appx-backup-2026-09-01-0830.json` — local time, zero-padded.
 *
 * The user browses these in their own file manager, so the stamp is readable
 * rather than epoch millis; padding it fixed-width means plain lexical sorting
 * is also chronological, which is what the rotation below relies on.
 */
export function backupFileName(date: Date): string {
  const stamp =
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `-${pad(date.getHours())}${pad(date.getMinutes())}`;
  return `appx-backup-${stamp}.json`;
}

function fileNameFromUri(uri: string): string {
  try {
    // SAF hands back an encoded document URI whose path separators are
    // themselves percent-encoded, so the name only appears after decoding.
    const decoded = decodeURIComponent(uri);
    return decoded.split('/').pop() ?? '';
  } catch {
    // Not valid encoding, so not a name we wrote. Reporting it as nameless
    // drops it from consideration; throwing would abort the whole rotation
    // over a file that isn't ours in the first place.
    return '';
  }
}

/**
 * Picks the backups to drop so that only the newest `keep` remain.
 *
 * Anything that does not match our own naming is left strictly alone: the user
 * grants a real folder of their own, and deleting one of their files would be
 * the worst possible outcome for a feature enabled to make them safer.
 */
export function selectBackupsToDelete(uris: string[], keep: number): string[] {
  const ours = uris
    .map((uri) => ({ uri, name: fileNameFromUri(uri) }))
    .filter(({ name }) => BACKUP_FILE_PATTERN.test(name))
    .sort((a, b) => a.name.localeCompare(b.name));

  return ours.slice(0, Math.max(0, ours.length - keep)).map(({ uri }) => uri);
}

export function shouldRunAutoBackup(state: AutoBackupState, now: Date): boolean {
  if (!state.autoBackupUri) {
    return false;
  }
  if (!state.lastBackupAt) {
    return true;
  }

  const elapsed = now.getTime() - state.lastBackupAt.getTime();
  // A negative gap means the stored time is in the future — a clock that was
  // wrong when we wrote it and has since been corrected. Waiting for it to
  // "expire" would strand the user without backups until that future arrives.
  return elapsed >= BACKUP_INTERVAL_MS || elapsed < 0;
}

/**
 * Loads the Storage Access Framework.
 *
 * Required here rather than imported at the top of the file: this is a native
 * module, and a build that lacks it throws on import. At module scope that
 * would break every importer — the Settings screen pulls this in, so one
 * unavailable module would take the whole screen down, navigation and all.
 * Deferred, the failure is contained to the backup that needed it.
 *
 * SAF lives in the `legacy` entry point: the current `File`/`Paths` API only
 * reaches inside the app sandbox, which is precisely the storage that an
 * uninstall erases — the one thing this feature exists to survive.
 */
function loadStorageAccessFramework() {
  const { StorageAccessFramework } =
    require('expo-file-system/legacy') as typeof import('expo-file-system/legacy');
  return StorageAccessFramework;
}

/**
 * Writes a snapshot into the user's granted folder if a day has passed.
 *
 * Never throws: the caller is a fire-and-forget effect on app launch, and a
 * failed backup must not be able to take the app down with it.
 *
 * @returns whether a backup was actually written.
 */
export async function runAutoBackupIfDue(
  db: BaseSQLiteDatabase<any, any>,
  now: Date = new Date(),
): Promise<boolean> {
  try {
    const repository = createAppSettingsRepository(db);
    const settings = await repository.get();
    if (!shouldRunAutoBackup(settings, now)) {
      return false;
    }

    const folderUri = settings.autoBackupUri as string;
    const saf = loadStorageAccessFramework();
    const snapshot = await buildExportSnapshot(db);

    const fileUri = await saf.createFileAsync(folderUri, backupFileName(now), 'application/json');
    await saf.writeAsStringAsync(fileUri, JSON.stringify(snapshot, null, 2));
    // Only after the write lands: recording a backup that never arrived would
    // tell the user they are covered when they are not.
    await repository.update({ lastBackupAt: now });

    await pruneOldBackups(saf, folderUri);
    return true;
  } catch (error) {
    console.error('Auto-backup failed', error);
    return false;
  }
}

/**
 * Drops the oldest backups beyond the retention limit.
 *
 * Its failures are swallowed rather than raised: by this point the snapshot is
 * already safely on disk, and an untidy folder is no reason to report the
 * backup as failed and redo it on every launch.
 */
async function pruneOldBackups(
  saf: ReturnType<typeof loadStorageAccessFramework>,
  folderUri: string,
): Promise<void> {
  try {
    const existing = await saf.readDirectoryAsync(folderUri);
    for (const uri of selectBackupsToDelete(existing, KEEP_BACKUPS)) {
      await saf.deleteAsync(uri);
    }
  } catch (error) {
    console.error('Auto-backup wrote its file but could not prune older ones', error);
  }
}

/**
 * Asks for a folder and remembers it, turning automatic backups on.
 *
 * The grant has to come from the user picking a directory themselves: since
 * Android's scoped storage there is no way to write outside the app's own
 * sandbox — the storage an uninstall erases — without one.
 *
 * @returns whether a folder is now stored.
 */
export async function enableAutoBackup(db: BaseSQLiteDatabase<any, any>): Promise<boolean> {
  try {
    const saf = loadStorageAccessFramework();
    // The folder picker is an activity of its own: leaving for it must not count
    // as leaving the app.
    suppressNextRelock();
    const permission = await saf.requestDirectoryPermissionsAsync();
    if (!permission.granted) {
      return false;
    }

    await createAppSettingsRepository(db).update({ autoBackupUri: permission.directoryUri });
    return true;
  } catch (error) {
    console.error('Could not enable auto-backup', error);
    return false;
  }
}

/**
 * Turns automatic backups off, forgetting the folder and the schedule.
 *
 * Files already written are deliberately left where they are: they are the
 * user's copies of their own data, in a folder they chose.
 */
export async function disableAutoBackup(db: BaseSQLiteDatabase<any, any>): Promise<void> {
  await createAppSettingsRepository(db).update({ autoBackupUri: null, lastBackupAt: null });
}
