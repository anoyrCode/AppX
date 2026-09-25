import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import { renderHook, act, waitFor } from '@testing-library/react-native';
import { runMigrations } from '../../db/migrations';
import { createAppSettingsRepository } from '../settings/appSettingsRepository';
import { addDays, startOfDay } from '@/lib/formatDate';
import { useBills } from './useBills';

let mockUuidCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `bill-uuid-${++mockUuidCounter}`),
}));

let mockNotificationCounter = 0;
// Each mock's own implementation takes a rest parameter so its inferred type
// accepts the spread call below (a zero-arg jest.fn() can't be spread into).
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

// The hook reloads on screen focus; outside a navigator that hook would throw,
// so stand in a version that simply runs the callback like a mount effect.
jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void) => {
    require('react').useEffect(callback, [callback]);
  },
}));

describe('useBills', () => {
  beforeEach(() => {
    mockUuidCounter = 0;
    mockNotificationCounter = 0;
    mockScheduleNotificationAsync.mockClear();
    mockCancelScheduledNotificationAsync.mockClear();
    const sqlite = new Database(':memory:');
    mockDb = drizzle(sqlite);
    runMigrations(mockDb);
  });

  it('creates a bill and schedules a reminder', async () => {
    const { result } = await renderHook(() => useBills());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createBill({
        name: 'Listrik PLN',
        amount: 350000,
        // Relative to the real clock: a fixed date here turned this test red
        // the day after it, once "upcoming" had become "overdue".
        dueDate: addDays(startOfDay(new Date()), 30),
        recurrence: 'once',
        recurrenceEndDate: null,
        maxPayments: null,
      });
    });

    expect(mockScheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(result.current.progress).toHaveLength(1);
    expect(result.current.progress[0].status).toBe('upcoming');
  });

  it('does not schedule a reminder for a new bill while reminders are switched off', async () => {
    // Turning the global switch off cancels the reminders that exist at that
    // moment; anything created afterwards has to respect the setting too,
    // otherwise notifications quietly come back.
    await createAppSettingsRepository(mockDb).update({ remindersEnabled: false });
    mockScheduleNotificationAsync.mockClear();

    const { result } = await renderHook(() => useBills());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createBill({
        name: 'Listrik PLN',
        amount: 350000,
        dueDate: new Date(2026, 8, 24),
        recurrence: 'once',
        recurrenceEndDate: null,
        maxPayments: null,
      });
    });

    expect(mockScheduleNotificationAsync).not.toHaveBeenCalled();
    expect(result.current.progress).toHaveLength(1);
  });

  it('marks a bill paid, cancels the old reminder, and advances a recurring bill to the next cycle', async () => {
    const { result } = await renderHook(() => useBills());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createBill({
        name: 'Internet Indihome',
        amount: 300000,
        dueDate: new Date(2026, 7, 1),
        recurrence: 'monthly',
        recurrenceEndDate: null,
        maxPayments: null,
      });
    });
    const billId = result.current.progress[0].bill.id;

    await act(async () => {
      await result.current.markPaid(billId);
    });

    expect(mockCancelScheduledNotificationAsync).toHaveBeenCalledTimes(1);
    expect(mockScheduleNotificationAsync).toHaveBeenCalledTimes(2);
    expect(result.current.progress[0].paymentsCount).toBe(1);
    expect(result.current.progress[0].nextDueDate.getMonth()).toBe(8);
  });

  it('stops scheduling once max payments is reached', async () => {
    const { result } = await renderHook(() => useBills());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createBill({
        name: 'Cicilan Motor',
        amount: 1500000,
        dueDate: new Date(2026, 7, 1),
        recurrence: 'monthly',
        recurrenceEndDate: null,
        maxPayments: 1,
      });
    });
    const billId = result.current.progress[0].bill.id;

    await act(async () => {
      await result.current.markPaid(billId);
    });

    expect(result.current.progress[0].status).toBe('paid');
    expect(result.current.progress[0].recurrenceEnded).toBe(true);
    // First schedule on create, no second schedule since the series is done.
    expect(mockScheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(mockCancelScheduledNotificationAsync).toHaveBeenCalledTimes(1);
  });

  it('cancels the reminder when a bill is removed', async () => {
    const { result } = await renderHook(() => useBills());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createBill({
        name: 'Air PDAM',
        amount: 20000,
        dueDate: new Date(2026, 8, 6),
        recurrence: 'once',
        recurrenceEndDate: null,
        maxPayments: null,
      });
    });
    const billId = result.current.progress[0].bill.id;

    await act(async () => {
      await result.current.removeBill(billId);
    });

    expect(mockCancelScheduledNotificationAsync).toHaveBeenCalledTimes(1);
    expect(result.current.progress).toHaveLength(0);
  });

  it('reschedules the reminder when a bill is edited', async () => {
    const { result } = await renderHook(() => useBills());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createBill({
        name: 'Air PDAM',
        amount: 20000,
        dueDate: new Date(2026, 8, 6),
        recurrence: 'once',
        recurrenceEndDate: null,
        maxPayments: null,
      });
    });
    const billId = result.current.progress[0].bill.id;

    await act(async () => {
      await result.current.updateBill(billId, { amount: 25000 });
    });

    expect(mockCancelScheduledNotificationAsync).toHaveBeenCalledTimes(1);
    expect(mockScheduleNotificationAsync).toHaveBeenCalledTimes(2);
    expect(result.current.progress[0].bill.amount).toBe(25000);
  });
});

describe('useBills when the reminder system fails', () => {
  // The bill (or its payment) is the user's real data; the reminder is a
  // convenience. Reminder trouble must never abort the write around it —
  // otherwise the row is saved, the screen reports nothing, and the user taps
  // again: a duplicate bill, or a bill paid twice.
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    mockUuidCounter = 0;
    mockNotificationCounter = 0;
    mockScheduleNotificationAsync.mockClear();
    mockCancelScheduledNotificationAsync.mockClear();
    const sqlite = new Database(':memory:');
    mockDb = drizzle(sqlite);
    runMigrations(mockDb);
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    errorSpy.mockRestore();
  });

  const monthlyBill = {
    name: 'Internet Indihome',
    amount: 300000,
    dueDate: new Date(2026, 8, 24),
    recurrence: 'monthly' as const,
    recurrenceEndDate: null,
    maxPayments: null,
  };

  it('still saves a new bill when its reminder cannot be scheduled', async () => {
    const { result } = await renderHook(() => useBills());
    await waitFor(() => expect(result.current.loading).toBe(false));
    mockScheduleNotificationAsync.mockRejectedValueOnce(new Error('alarm refused'));

    await act(async () => {
      await result.current.createBill(monthlyBill);
    });

    expect(result.current.progress).toHaveLength(1);
    expect(result.current.progress[0].bill.notificationId).toBeNull();
  });

  it('records a payment exactly once even if rescheduling then fails', async () => {
    const { result } = await renderHook(() => useBills());
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      await result.current.createBill(monthlyBill);
    });
    const id = result.current.progress[0].bill.id;
    mockScheduleNotificationAsync.mockRejectedValueOnce(new Error('alarm refused'));

    await act(async () => {
      await result.current.markPaid(id);
    });

    expect(result.current.progress[0].paymentsCount).toBe(1);
  });

  it('still removes a bill when cancelling its reminder fails', async () => {
    const { result } = await renderHook(() => useBills());
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      await result.current.createBill(monthlyBill);
    });
    const id = result.current.progress[0].bill.id;
    mockCancelScheduledNotificationAsync.mockRejectedValueOnce(new Error('already gone'));

    await act(async () => {
      await result.current.removeBill(id);
    });

    expect(result.current.progress).toHaveLength(0);
  });
});
