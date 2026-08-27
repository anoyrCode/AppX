import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import { cancelBillReminder, scheduleBillReminder } from '@/features/bill/billNotifications';
import { createBillPaymentRepository } from '@/features/bill/billPaymentRepository';
import { createBillRepository } from '@/features/bill/billRepository';
import { calculateBillStatus } from '@/features/bill/calculateBillStatus';
import { cancelTaskReminder, scheduleTaskReminder } from '@/features/task/taskNotifications';
import { createTaskCompletionRepository } from '@/features/task/taskCompletionRepository';
import { createTaskRepository } from '@/features/task/taskRepository';
import { calculateTaskStatus } from '@/features/task/calculateTaskStatus';
import { createAppSettingsRepository } from '@/features/settings/appSettingsRepository';

/**
 * Whether the user currently wants reminders at all.
 *
 * The global switch cancels existing reminders when it is turned off, but
 * bills and tasks created afterwards must respect it too — otherwise
 * notifications quietly reappear the next time something is added.
 */
export async function remindersAreEnabled(db: BaseSQLiteDatabase<any, any>): Promise<boolean> {
  return (await createAppSettingsRepository(db).get()).remindersEnabled;
}

/** Cancels every currently-scheduled bill/task reminder and clears their stored notificationId. */
export async function cancelAllReminders(db: BaseSQLiteDatabase<any, any>): Promise<void> {
  const billRepo = createBillRepository(db);
  const taskRepo = createTaskRepository(db);
  const [bills, tasks] = await Promise.all([billRepo.findAll(), taskRepo.findAll()]);

  for (const bill of bills) {
    if (bill.notificationId) {
      await cancelBillReminder(bill.notificationId);
      await billRepo.update(bill.id, { notificationId: null });
    }
  }
  for (const task of tasks) {
    if (task.notificationId) {
      await cancelTaskReminder(task.notificationId);
      await taskRepo.update(task.id, { notificationId: null });
    }
  }
}

/**
 * Cancels any existing reminder and schedules a fresh one for every bill/task
 * whose recurrence hasn't ended yet. Used both by the reminder toggle
 * (turning it back on) and after a data import (imported notificationIds are
 * meaningless on this device/OS instance).
 */
export async function rescheduleAllReminders(db: BaseSQLiteDatabase<any, any>): Promise<void> {
  const billRepo = createBillRepository(db);
  const paymentRepo = createBillPaymentRepository(db);
  const taskRepo = createTaskRepository(db);
  const completionRepo = createTaskCompletionRepository(db);

  const [bills, payments, tasks, completions] = await Promise.all([
    billRepo.findAll(),
    paymentRepo.findAll(),
    taskRepo.findAll(),
    completionRepo.findAll(),
  ]);

  const today = new Date();

  for (const progress of calculateBillStatus(bills, payments, today)) {
    if (progress.bill.notificationId) {
      await cancelBillReminder(progress.bill.notificationId);
    }
    const notificationId = progress.recurrenceEnded
      ? null
      : await scheduleBillReminder(progress.bill, progress.nextDueDate);
    await billRepo.update(progress.bill.id, { notificationId });
  }

  for (const progress of calculateTaskStatus(tasks, completions, today)) {
    if (progress.task.notificationId) {
      await cancelTaskReminder(progress.task.notificationId);
    }
    const notificationId = progress.recurrenceEnded
      ? null
      : await scheduleTaskReminder(progress.task, progress.nextDueDate);
    await taskRepo.update(progress.task.id, { notificationId });
  }
}
