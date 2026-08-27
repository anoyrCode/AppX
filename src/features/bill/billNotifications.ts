import { formatCurrency } from '@/lib/formatCurrency';
import { formatDate } from '@/lib/formatDate';
import type { Bill } from './billRepository';

const CHANNEL_ID = 'bill-reminders';

/**
 * Loads expo-notifications on demand.
 *
 * Kept out of module scope because it is a native module: a build without it
 * throws on import, which would stop this file evaluating and take every
 * importer down with it — the Settings screen reaches this file through the
 * reminder sync, so one absent module would cost the whole screen. Deferred,
 * only reminder scheduling itself fails.
 */
function loadNotifications() {
  return require('expo-notifications') as typeof import('expo-notifications');
}

/** Requests permission and (re)creates the Android channel — safe to call before every schedule. */
async function ensureNotificationSetup(): Promise<void> {
  const Notifications = loadNotifications();
  await Notifications.requestPermissionsAsync();
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Pengingat Tagihan',
    importance: Notifications.AndroidImportance.MAX,
  });
}

/** Schedules a local reminder for 09:00 the day before dueDate. Returns the OS notification id. */
export async function scheduleBillReminder(bill: Bill, dueDate: Date): Promise<string> {
  await ensureNotificationSetup();
  const Notifications = loadNotifications();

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
  await loadNotifications().cancelScheduledNotificationAsync(notificationId);
}
