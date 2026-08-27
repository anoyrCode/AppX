import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import { renderHook, act, waitFor } from '@testing-library/react-native';
import { runMigrations } from '../../db/migrations';
import { createAppSettingsRepository } from '../settings/appSettingsRepository';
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
        dueDate: new Date(2026, 8, 24),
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
