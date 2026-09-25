import { suppressNextRelock } from '@/features/security/appLockGuard';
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
  // The permission dialog is its own activity (only ever shown the first time),
  // so leaving for it must not count as leaving the app.
  suppressNextRelock();
  await Notifications.requestPermissionsAsync();
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Pengingat Tugas',
    importance: Notifications.AndroidImportance.MAX,
  });
}

/**
 * Schedules a local reminder for 09:00 the day before dueDate. Returns the OS
 * notification id, or null when no reminder could be set.
 *
 * Never throws: a reminder is a convenience layered on the task, and callers
 * run this right after the task or its completion has already been written. A
 * throw here would abort them halfway — the row saved, the screen silent, and
 * the user tapping again to create a duplicate or complete the task twice.
 */
export async function scheduleTaskReminder(task: Task, dueDate: Date): Promise<string | null> {
  try {
    await ensureNotificationSetup();
    const Notifications = loadNotifications();

    const trigger = new Date(dueDate);
    trigger.setDate(trigger.getDate() - 1);
    trigger.setHours(9, 0, 0, 0);

    return await Notifications.scheduleNotificationAsync({
      content: {
        title: `Tugas "${task.title}" jatuh tempo besok`,
        body: `Jatuh tempo ${formatDate(dueDate)}`,
      },
      // Without channelId Android posts to expo's fallback channel, not the one
      // set up above.
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: trigger,
        channelId: CHANNEL_ID,
      },
    });
  } catch (error) {
    console.error('scheduleTaskReminder: could not schedule the reminder', error);
    return null;
  }
}

/** Never throws, for the same reason as scheduling: cancelling must not block deleting or completing. */
export async function cancelTaskReminder(notificationId: string): Promise<void> {
  try {
    await loadNotifications().cancelScheduledNotificationAsync(notificationId);
  } catch (error) {
    console.error('cancelTaskReminder: could not cancel the reminder', error);
  }
}
