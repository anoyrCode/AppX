import * as Notifications from 'expo-notifications';
import { formatCurrency } from '@/lib/formatCurrency';
import { formatDate } from '@/lib/formatDate';
import type { Bill } from './billRepository';

const CHANNEL_ID = 'bill-reminders';

/** Requests permission and (re)creates the Android channel — safe to call before every schedule. */
async function ensureNotificationSetup(): Promise<void> {
  await Notifications.requestPermissionsAsync();
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Pengingat Tagihan',
    importance: Notifications.AndroidImportance.MAX,
  });
}

/** Schedules a local reminder for 09:00 the day before dueDate. Returns the OS notification id. */
export async function scheduleBillReminder(bill: Bill, dueDate: Date): Promise<string> {
  await ensureNotificationSetup();

  const trigger = new Date(dueDate);
  trigger.setDate(trigger.getDate() - 1);
  trigger.setHours(9, 0, 0, 0);

  return Notifications.scheduleNotificationAsync({
    content: {
      title: `Tagihan ${bill.name} jatuh tempo besok`,
      body: `${formatCurrency(bill.amount)} jatuh tempo ${formatDate(dueDate)}`,
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: trigger },
  });
}

export async function cancelBillReminder(notificationId: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}
