import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import { renderHook, act, waitFor } from '@testing-library/react-native';
import { runMigrations } from '../../db/migrations';
import { categories } from '../../db/schema';
import { createBillRepository } from '../bill/billRepository';
import { useAppSettings } from './useAppSettings';

let mockUuidCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `uuid-${++mockUuidCounter}`),
}));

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

let mockDb: BaseSQLiteDatabase<any, any>;
jest.mock('@/db/DbProvider', () => ({
  useDb: () => mockDb,
}));

jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void) => {
    require('react').useEffect(callback, [callback]);
  },
}));

describe('useAppSettings', () => {
  beforeEach(() => {
    mockUuidCounter = 0;
    mockNotificationCounter = 0;
    mockScheduleNotificationAsync.mockClear();
    mockCancelScheduledNotificationAsync.mockClear();
    const sqlite = new Database(':memory:');
    mockDb = drizzle(sqlite);
    runMigrations(mockDb);
    mockDb
      .insert(categories)
      .values({ id: 'c1', name: 'Bills', icon: 'card', color: '#000', type: 'expense', createdAt: new Date() })
      .run();
  });

  it('loads default settings', async () => {
    const { result } = await renderHook(() => useAppSettings());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.settings?.theme).toBe('system');
    expect(result.current.settings?.remindersEnabled).toBe(true);
  });

  it('updates the theme', async () => {
    const { result } = await renderHook(() => useAppSettings());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.setTheme('dark');
    });

    expect(result.current.settings?.theme).toBe('dark');
  });

  it('cancels every scheduled reminder when reminders are turned off', async () => {
    await createBillRepository(mockDb).create({
      name: 'Listrik',
      amount: 100000,
      dueDate: new Date(2026, 8, 1),
      recurrence: 'once',
      recurrenceEndDate: null,
      maxPayments: null,
    });
    const billRepo = createBillRepository(mockDb);
    const [bill] = await billRepo.findAll();
    await billRepo.update(bill.id, { notificationId: 'existing-notif' });

    const { result } = await renderHook(() => useAppSettings());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.setRemindersEnabled(false);
    });

    expect(mockCancelScheduledNotificationAsync).toHaveBeenCalledWith('existing-notif');
    expect(result.current.settings?.remindersEnabled).toBe(false);
  });

  it('reschedules every active reminder when reminders are turned back on', async () => {
    await createBillRepository(mockDb).create({
      name: 'Listrik',
      amount: 100000,
      dueDate: new Date(2026, 8, 1),
      recurrence: 'once',
      recurrenceEndDate: null,
      maxPayments: null,
    });

    const { result } = await renderHook(() => useAppSettings());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.setRemindersEnabled(true);
    });

    expect(mockScheduleNotificationAsync).toHaveBeenCalledTimes(1);
  });
});

describe('useAppSettings and automatic backups', () => {
  const FOLDER = 'content://com.android.externalstorage.documents/tree/primary%3ADownload';

  beforeEach(() => {
    // Its own database per test: leaning on the one the block above happened
    // to leave behind would make these pass or fail on run order.
    const sqlite = new Database(':memory:');
    mockDb = drizzle(sqlite);
    runMigrations(mockDb);
    jest.clearAllMocks();
  });

  it('shows the folder straight away once the user grants one', async () => {
    // The row has to redraw on the spot: a switch that flips back because the
    // screen still holds the old value reads as the grant having failed.
    mockSaf.requestDirectoryPermissionsAsync.mockResolvedValue({ granted: true, directoryUri: FOLDER });
    const { result } = await renderHook(() => useAppSettings());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.setAutoBackupEnabled(true);
    });

    expect(result.current.settings?.autoBackupUri).toBe(FOLDER);
  });

  it('leaves the switch off when the user backs out of the folder picker', async () => {
    mockSaf.requestDirectoryPermissionsAsync.mockResolvedValue({ granted: false, directoryUri: '' });
    const { result } = await renderHook(() => useAppSettings());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.setAutoBackupEnabled(true);
    });

    expect(result.current.settings?.autoBackupUri).toBeNull();
  });

  it('clears the folder when switched off', async () => {
    mockSaf.requestDirectoryPermissionsAsync.mockResolvedValue({ granted: true, directoryUri: FOLDER });
    const { result } = await renderHook(() => useAppSettings());
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      await result.current.setAutoBackupEnabled(true);
    });

    await act(async () => {
      await result.current.setAutoBackupEnabled(false);
    });

    expect(result.current.settings?.autoBackupUri).toBeNull();
  });
});
