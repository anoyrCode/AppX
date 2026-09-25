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

import { cancelBillReminder, scheduleBillReminder } from './billNotifications';
import type { Bill } from './billRepository';
import { consumeRelockSuppression } from '../security/appLockGuard';

interface ScheduledCall {
  content: { title: string; body: string };
  trigger: { date: Date; channelId?: string };
}

function bill(overrides: Partial<Bill>): Bill {
  return {
    id: 'b1',
    name: 'Listrik PLN',
    amount: 350000,
    dueDate: new Date(2026, 7, 24),
    recurrence: 'once',
    recurrenceEndDate: null,
    maxPayments: null,
    notificationId: null,
    createdAt: new Date(),
    ...overrides,
  };
}

describe('scheduleBillReminder', () => {
  beforeEach(() => {
    mockRequestPermissionsAsync.mockClear();
    mockSetNotificationChannelAsync.mockClear();
    mockScheduleNotificationAsync.mockClear();
  });

  it('requests permission and sets up the Android channel before scheduling', async () => {
    await scheduleBillReminder(bill({}), new Date(2026, 7, 24));

    expect(mockRequestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(mockSetNotificationChannelAsync).toHaveBeenCalledWith(
      'bill-reminders',
      expect.objectContaining({ importance: 5 })
    );
  });

  it('posts the reminder to the channel it sets up', async () => {
    // Without a channelId on the trigger, Android posts to expo's fallback
    // channel, and the high-importance channel created above is never used.
    await scheduleBillReminder(bill({}), new Date(2026, 7, 24));

    const call = mockScheduleNotificationAsync.mock.calls[0][0] as ScheduledCall;
    expect(call.trigger.channelId).toBe('bill-reminders');
  });

  it('schedules for 09:00 the day before the due date', async () => {
    await scheduleBillReminder(bill({}), new Date(2026, 7, 24));

    const call = mockScheduleNotificationAsync.mock.calls[0][0] as ScheduledCall;
    expect(call.trigger.date.getDate()).toBe(23);
    expect(call.trigger.date.getHours()).toBe(9);
  });

  it('includes the bill name and amount in the notification content', async () => {
    await scheduleBillReminder(bill({ name: 'Internet Indihome', amount: 300000 }), new Date(2026, 7, 24));

    const call = mockScheduleNotificationAsync.mock.calls[0][0] as ScheduledCall;
    expect(call.content.title).toContain('Internet Indihome');
    expect(call.content.body).toContain('300.000');
  });

  it('returns the notification id from the OS', async () => {
    const id = await scheduleBillReminder(bill({}), new Date(2026, 7, 24));
    expect(id).toBe('notif-1');
  });

  it('announces the permission prompt, so coming back from it does not lock the app', async () => {
    consumeRelockSuppression();

    await scheduleBillReminder(bill({}), new Date(2026, 7, 24));

    expect(consumeRelockSuppression()).toBe(true);
  });
});

describe('cancelBillReminder', () => {
  it('cancels the notification by id', async () => {
    await cancelBillReminder('notif-1');
    expect(mockCancelScheduledNotificationAsync).toHaveBeenCalledWith('notif-1');
  });
});

describe('when the notification system fails', () => {
  // A reminder is a convenience layered on top of the bill; if the OS refuses
  // it (module missing, permission machinery erroring), that must not surface
  // as a failure of whatever the user was actually doing.
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    mockRequestPermissionsAsync.mockClear();
    mockScheduleNotificationAsync.mockClear();
    mockCancelScheduledNotificationAsync.mockClear();
    errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    errorSpy.mockRestore();
  });

  it('resolves null rather than throwing when scheduling fails', async () => {
    mockScheduleNotificationAsync.mockRejectedValueOnce(new Error('alarm refused'));

    await expect(scheduleBillReminder(bill({}), new Date(2026, 7, 24))).resolves.toBeNull();
  });

  it('resolves null rather than throwing when permission setup fails', async () => {
    mockRequestPermissionsAsync.mockRejectedValueOnce(new Error('no permission service'));

    await expect(scheduleBillReminder(bill({}), new Date(2026, 7, 24))).resolves.toBeNull();
    expect(mockScheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('resolves rather than throwing when cancelling fails', async () => {
    mockCancelScheduledNotificationAsync.mockRejectedValueOnce(new Error('already gone'));

    await expect(cancelBillReminder('notif-1')).resolves.toBeUndefined();
  });
});
