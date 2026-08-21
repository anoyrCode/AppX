const mockRequestPermissionsAsync = jest.fn((..._args: unknown[]) => Promise.resolve());
const mockSetNotificationChannelAsync = jest.fn((..._args: unknown[]) => Promise.resolve());
const mockScheduleNotificationAsync = jest.fn((..._args: unknown[]) => Promise.resolve('notif-1'));
const mockCancelScheduledNotificationAsync = jest.fn((..._args: unknown[]) => Promise.resolve());

jest.mock('expo-notifications', () => ({
  requestPermissionsAsync: (...args: unknown[]) => mockRequestPermissionsAsync(...args),
  setNotificationChannelAsync: (...args: unknown[]) => mockSetNotificationChannelAsync(...args),
  scheduleNotificationAsync: (...args: unknown[]) => mockScheduleNotificationAsync(...args),
  cancelScheduledNotificationAsync: (...args: unknown[]) => mockCancelScheduledNotificationAsync(...args),
  SchedulableTriggerInputTypes: { DATE: 'date' },
  AndroidImportance: { MAX: 5 },
}));

import { cancelTaskReminder, scheduleTaskReminder } from './taskNotifications';
import type { Task } from './taskRepository';

interface ScheduledCall {
  content: { title: string; body: string };
  trigger: { date: Date };
}

function task(overrides: Partial<Task>): Task {
  return {
    id: 't1',
    title: 'Bayar cicilan motor',
    dueDate: new Date(2026, 7, 24),
    priority: 'high',
    recurrence: 'once',
    recurrenceEndDate: null,
    maxOccurrences: null,
    notificationId: null,
    createdAt: new Date(),
    ...overrides,
  };
}

describe('scheduleTaskReminder', () => {
  beforeEach(() => {
    mockRequestPermissionsAsync.mockClear();
    mockSetNotificationChannelAsync.mockClear();
    mockScheduleNotificationAsync.mockClear();
  });

  it('requests permission and sets up the Android channel before scheduling', async () => {
    await scheduleTaskReminder(task({}), new Date(2026, 7, 24));

    expect(mockRequestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(mockSetNotificationChannelAsync).toHaveBeenCalledWith(
      'task-reminders',
      expect.objectContaining({ importance: 5 })
    );
  });

  it('schedules for 09:00 the day before the due date', async () => {
    await scheduleTaskReminder(task({}), new Date(2026, 7, 24));

    const call = mockScheduleNotificationAsync.mock.calls[0][0] as ScheduledCall;
    expect(call.trigger.date.getDate()).toBe(23);
    expect(call.trigger.date.getHours()).toBe(9);
  });

  it('includes the task title in the notification content', async () => {
    await scheduleTaskReminder(task({ title: 'Transfer ke rekening bersama' }), new Date(2026, 7, 24));

    const call = mockScheduleNotificationAsync.mock.calls[0][0] as ScheduledCall;
    expect(call.content.title).toContain('Transfer ke rekening bersama');
  });

  it('returns the notification id from the OS', async () => {
    const id = await scheduleTaskReminder(task({}), new Date(2026, 7, 24));
    expect(id).toBe('notif-1');
  });
});

describe('cancelTaskReminder', () => {
  it('cancels the notification by id', async () => {
    await cancelTaskReminder('notif-1');
    expect(mockCancelScheduledNotificationAsync).toHaveBeenCalledWith('notif-1');
  });
});
