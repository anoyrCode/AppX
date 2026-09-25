import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import { renderHook, act, waitFor } from '@testing-library/react-native';
import { runMigrations } from '../../db/migrations';
import { createAppSettingsRepository } from '../settings/appSettingsRepository';
import { addDays, startOfDay } from '@/lib/formatDate';
import { useTasks } from './useTasks';

let mockUuidCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `task-uuid-${++mockUuidCounter}`),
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

describe('useTasks', () => {
  beforeEach(() => {
    mockUuidCounter = 0;
    mockNotificationCounter = 0;
    mockScheduleNotificationAsync.mockClear();
    mockCancelScheduledNotificationAsync.mockClear();
    const sqlite = new Database(':memory:');
    mockDb = drizzle(sqlite);
    runMigrations(mockDb);
  });

  it('creates a task and schedules a reminder', async () => {
    const { result } = await renderHook(() => useTasks());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createTask({
        title: 'Bayar internet',
        // Relative to the real clock: a fixed date here turned this test red
        // the day after it, once "upcoming" had become "overdue".
        dueDate: addDays(startOfDay(new Date()), 30),
        priority: 'medium',
        recurrence: 'once',
        recurrenceEndDate: null,
        maxOccurrences: null,
      });
    });

    expect(mockScheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(result.current.progress).toHaveLength(1);
    expect(result.current.progress[0].status).toBe('upcoming');
  });

  it('does not schedule a reminder for a new task while reminders are switched off', async () => {
    // Same contract as bills: the global switch has to hold for anything
    // created after it was turned off, not just what existed at the time.
    await createAppSettingsRepository(mockDb).update({ remindersEnabled: false });
    mockScheduleNotificationAsync.mockClear();

    const { result } = await renderHook(() => useTasks());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createTask({
        title: 'Bayar internet',
        dueDate: new Date(2026, 8, 24),
        priority: 'medium',
        recurrence: 'once',
        recurrenceEndDate: null,
        maxOccurrences: null,
      });
    });

    expect(mockScheduleNotificationAsync).not.toHaveBeenCalled();
    expect(result.current.progress).toHaveLength(1);
  });

  it('marks a task complete, cancels the old reminder, and advances a recurring task to the next cycle', async () => {
    const { result } = await renderHook(() => useTasks());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createTask({
        title: 'Bayar cicilan motor',
        dueDate: new Date(2026, 7, 1),
        priority: 'high',
        recurrence: 'monthly',
        recurrenceEndDate: null,
        maxOccurrences: null,
      });
    });
    const taskId = result.current.progress[0].task.id;

    await act(async () => {
      await result.current.markComplete(taskId);
    });

    expect(mockCancelScheduledNotificationAsync).toHaveBeenCalledTimes(1);
    expect(mockScheduleNotificationAsync).toHaveBeenCalledTimes(2);
    expect(result.current.progress[0].completionsCount).toBe(1);
    expect(result.current.progress[0].nextDueDate.getMonth()).toBe(8);
  });

  it('stops scheduling once max occurrences is reached', async () => {
    const { result } = await renderHook(() => useTasks());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createTask({
        title: 'Cicilan Motor',
        dueDate: new Date(2026, 7, 1),
        priority: 'high',
        recurrence: 'monthly',
        recurrenceEndDate: null,
        maxOccurrences: 1,
      });
    });
    const taskId = result.current.progress[0].task.id;

    await act(async () => {
      await result.current.markComplete(taskId);
    });

    expect(result.current.progress[0].status).toBe('completed');
    expect(result.current.progress[0].recurrenceEnded).toBe(true);
    // First schedule on create, no second schedule since the series is done.
    expect(mockScheduleNotificationAsync).toHaveBeenCalledTimes(1);
    expect(mockCancelScheduledNotificationAsync).toHaveBeenCalledTimes(1);
  });

  it('cancels the reminder when a task is removed', async () => {
    const { result } = await renderHook(() => useTasks());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createTask({
        title: 'Bayar air PDAM',
        dueDate: new Date(2026, 8, 6),
        priority: 'low',
        recurrence: 'once',
        recurrenceEndDate: null,
        maxOccurrences: null,
      });
    });
    const taskId = result.current.progress[0].task.id;

    await act(async () => {
      await result.current.removeTask(taskId);
    });

    expect(mockCancelScheduledNotificationAsync).toHaveBeenCalledTimes(1);
    expect(result.current.progress).toHaveLength(0);
  });

  it('reschedules the reminder when a task is edited', async () => {
    const { result } = await renderHook(() => useTasks());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createTask({
        title: 'Bayar air PDAM',
        dueDate: new Date(2026, 8, 6),
        priority: 'low',
        recurrence: 'once',
        recurrenceEndDate: null,
        maxOccurrences: null,
      });
    });
    const taskId = result.current.progress[0].task.id;

    await act(async () => {
      await result.current.updateTask(taskId, { priority: 'high' });
    });

    expect(mockCancelScheduledNotificationAsync).toHaveBeenCalledTimes(1);
    expect(mockScheduleNotificationAsync).toHaveBeenCalledTimes(2);
    expect(result.current.progress[0].task.priority).toBe('high');
  });
});

describe('useTasks when the reminder system fails', () => {
  // The task (or its completion) is the user's real data; the reminder is a
  // convenience. Reminder trouble must never abort the write around it —
  // otherwise the row is saved, the screen reports nothing, and the user taps
  // again: a duplicate task, or a task completed twice.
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

  const dailyTask = {
    title: 'Catat pengeluaran',
    dueDate: new Date(2026, 8, 24),
    priority: 'medium' as const,
    recurrence: 'daily' as const,
    recurrenceEndDate: null,
    maxOccurrences: null,
  };

  it('still saves a new task when its reminder cannot be scheduled', async () => {
    const { result } = await renderHook(() => useTasks());
    await waitFor(() => expect(result.current.loading).toBe(false));
    mockScheduleNotificationAsync.mockRejectedValueOnce(new Error('alarm refused'));

    await act(async () => {
      await result.current.createTask(dailyTask);
    });

    expect(result.current.progress).toHaveLength(1);
    expect(result.current.progress[0].task.notificationId).toBeNull();
  });

  it('records a completion exactly once even if rescheduling then fails', async () => {
    const { result } = await renderHook(() => useTasks());
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      await result.current.createTask(dailyTask);
    });
    const id = result.current.progress[0].task.id;
    mockScheduleNotificationAsync.mockRejectedValueOnce(new Error('alarm refused'));

    await act(async () => {
      await result.current.markComplete(id);
    });

    expect(result.current.progress[0].completionsCount).toBe(1);
  });

  it('still removes a task when cancelling its reminder fails', async () => {
    const { result } = await renderHook(() => useTasks());
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      await result.current.createTask(dailyTask);
    });
    const id = result.current.progress[0].task.id;
    mockCancelScheduledNotificationAsync.mockRejectedValueOnce(new Error('already gone'));

    await act(async () => {
      await result.current.removeTask(id);
    });

    expect(result.current.progress).toHaveLength(0);
  });
});
