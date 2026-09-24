const mockEntries: { name: string; delete: jest.Mock }[] = [];

jest.mock('expo-file-system', () => ({
  Directory: class {
    list() {
      return mockEntries;
    }
  },
  Paths: { cache: 'file:///mock/cache/' },
}));

import {
  EXPORT_FILE_PATTERN,
  EXPORT_MAX_AGE_MS,
  exportFileName,
  pruneStaleExports,
} from './exportCache';

const NOW = new Date(2026, 8, 24, 12, 0, 0);

function cacheEntry(name: string) {
  const entry = { name, delete: jest.fn() };
  mockEntries.push(entry);
  return entry;
}

function exportMadeAgo(ms: number) {
  return cacheEntry(exportFileName(NOW.getTime() - ms));
}

describe('pruneStaleExports', () => {
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    mockEntries.length = 0;
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    errorSpy.mockRestore();
  });

  it('removes an export older than the cutoff', () => {
    const stale = exportMadeAgo(EXPORT_MAX_AGE_MS + 1);

    const removed = pruneStaleExports(NOW);

    expect(stale.delete).toHaveBeenCalledTimes(1);
    expect(removed).toBe(1);
  });

  it('keeps an export made within the cutoff, since the app it was shared to may still be reading it', () => {
    // Sharing hands over a URI, not a copy: the receiving app opens the file
    // some time after the share sheet closes. Deleting it straight away would
    // make sharing to a slow app fail.
    const fresh = exportMadeAgo(EXPORT_MAX_AGE_MS - 1);

    const removed = pruneStaleExports(NOW);

    expect(fresh.delete).not.toHaveBeenCalled();
    expect(removed).toBe(0);
  });

  it('keeps a file stamped in the future, as when the clock was set back', () => {
    const odd = exportMadeAgo(-60 * 60 * 1000);

    pruneStaleExports(NOW);

    expect(odd.delete).not.toHaveBeenCalled();
  });

  it('leaves alone everything that is not one of its own exports', () => {
    // The cache also holds files that belong to other things, including copies
    // the document picker makes; only names this module writes are fair game.
    const others = [
      cacheEntry('DocumentPicker'),
      cacheEntry('notes.json'),
      cacheEntry('appx-backup-abc.json'),
      cacheEntry('appx-backup-1000.json.bak'),
      cacheEntry('my-appx-backup-1000.json'),
      cacheEntry('appx-backup-2026-09-01-0830.json'),
    ];

    const removed = pruneStaleExports(NOW);

    for (const other of others) {
      expect(other.delete).not.toHaveBeenCalled();
    }
    expect(removed).toBe(0);
  });

  it('carries on with the rest when one file cannot be deleted', () => {
    const stuck = exportMadeAgo(EXPORT_MAX_AGE_MS * 3);
    stuck.delete.mockImplementation(() => {
      throw new Error('in use');
    });
    const other = exportMadeAgo(EXPORT_MAX_AGE_MS * 2);

    const removed = pruneStaleExports(NOW);

    expect(other.delete).toHaveBeenCalledTimes(1);
    expect(removed).toBe(1);
  });

  it('never throws when the file system module is unavailable', () => {
    // A build that lacks the native module throws on require; this runs on
    // every launch, so it must not be able to take the app down with it.
    let removed = -1;
    jest.isolateModules(() => {
      jest.doMock('expo-file-system', () => {
        throw new Error('native module missing');
      });
      const { pruneStaleExports: isolated } = require('./exportCache');
      removed = isolated(NOW);
    });

    expect(removed).toBe(0);
  });
});

describe('exportFileName', () => {
  it('is recognised by the pattern used to clean up', () => {
    expect(EXPORT_FILE_PATTERN.test(exportFileName(1789000000000))).toBe(true);
  });

  it('carries its creation time, so its age can be told from the name alone', () => {
    const match = EXPORT_FILE_PATTERN.exec(exportFileName(1789000000000));

    expect(Number(match?.[1])).toBe(1789000000000);
  });
});
