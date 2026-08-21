import * as Notifications from 'expo-notifications';
import { formatDate } from '@/lib/formatDate';
import type { Task } from './taskRepository';

const CHANNEL_ID = 'task-reminders';

/** Requests permission and (re)creates the Android channel — safe to call before every schedule. */
async function ensureNotificationSetup(): Promise<void> {
  await Notifications.requestPermissionsAsync();
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Pengingat Tugas',
    importance: Notifications.AndroidImportance.MAX,
  });
}

/** Schedules a local reminder for 09:00 the day before dueDate. Returns the OS notification id. */
export async function scheduleTaskReminder(task: Task, dueDate: Date): Promise<string> {
  await ensureNotificationSetup();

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
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}
