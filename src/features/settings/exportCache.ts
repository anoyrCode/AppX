/**
 * How long an export stays in the cache before it is considered handed over.
 *
 * Sharing gives the receiving app a URI, not a copy, and that app opens the
 * file some time after the share sheet closes — `shareAsync` resolves as the
 * sheet is dismissed, not when the file has been read. Deleting straight
 * after sharing would therefore break sharing to any app that is slow to open
 * it, so exports are given an hour and cleaned up on a later run instead.
 */
export const EXPORT_MAX_AGE_MS = 60 * 60 * 1000;

/**
 * `appx-backup-<creation time in ms>.json`. Matches only what `exportFileName`
 * writes, so nothing else in the cache is ever touched — and, as it carries its
 * creation time, an export's age is known from its name alone.
 */
export const EXPORT_FILE_PATTERN = /^appx-backup-(\d+)\.json$/;

export function exportFileName(createdAt: number = Date.now()): string {
  return `appx-backup-${createdAt}.json`;
}

/**
 * Deletes exports old enough that whatever they were shared to has long since
 * read them.
 *
 * Each export is a plaintext copy of the user's finances sitting next to a
 * database that is otherwise encrypted, and nothing else removes it: left
 * alone it stays until the OS happens to reclaim the cache.
 *
 * Never throws: it runs on every launch, and a build without the native file
 * system module must not be able to take the app down with it.
 *
 * @returns how many files were removed.
 */
export function pruneStaleExports(now: Date = new Date()): number {
  try {
    // Required here rather than at the top of the file: a native module that
    // is missing from the build throws on import, which would fail every
    // importer of this file — see the note on exportData.ts.
    const { Directory, Paths } = require('expo-file-system') as typeof import('expo-file-system');

    let removed = 0;
    for (const entry of new Directory(Paths.cache).list()) {
      const match = EXPORT_FILE_PATTERN.exec(entry.name);
      if (!match) {
        continue;
      }

      // A negative age (stamped in the future, i.e. the clock was set back) is
      // kept: it may be a file still in use, and it ages out once time catches up.
      const age = now.getTime() - Number(match[1]);
      if (age < EXPORT_MAX_AGE_MS) {
        continue;
      }

      try {
        entry.delete();
        removed += 1;
      } catch (error) {
        console.error('pruneStaleExports: could not delete an old export', error);
      }
    }
    return removed;
  } catch (error) {
    console.error('pruneStaleExports: could not clean the cache', error);
    return 0;
  }
}
