import { formatDate } from '@/lib/formatDate';
import type { Task } from './taskRepository';

const CHANNEL_ID = 'task-reminders';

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
    name: 'Pengingat Tugas',
    importance: Notifications.AndroidImportance.MAX,
  });
}

/** Schedules a local reminder for 09:00 the day before dueDate. Returns the OS notification id. */
export async function scheduleTaskReminder(task: Task, dueDate: Date): Promise<string> {
  await ensureNotificationSetup();
  const Notifications = loadNotifications();

  const trigger = new Date(dueDate);
  trigger.setDate(trigger.getDate() - 1);
  trigger.setHours(9, 0, 0, 0);

  return Notifications.scheduleNotificationAsync({
    content: {
      title: `Tugas "${task.title}" jatuh tempo besok`,
      body: `Jatuh tempo ${formatDate(dueDate)}`,
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: trigger },
  });
}

export async function cancelTaskReminder(notificationId: string): Promise<void> {
  await loadNotifications().cancelScheduledNotificationAsync(notificationId);
}
