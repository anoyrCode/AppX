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

interface ScheduledCall {
  content: { title: string; body: string };
  trigger: { date: Date };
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
});

describe('cancelBillReminder', () => {
  it('cancels the notification by id', async () => {
    await cancelBillReminder('notif-1');
    expect(mockCancelScheduledNotificationAsync).toHaveBeenCalledWith('notif-1');
  });
});
