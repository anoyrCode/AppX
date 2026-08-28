import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useDb } from '@/db/DbProvider';
import { createTaskCompletionRepository } from './taskCompletionRepository';
import { createTaskRepository, type CreateTaskInput, type Task } from './taskRepository';
import { calculateTaskStatus, type TaskProgress } from './calculateTaskStatus';
import { cancelTaskReminder, scheduleTaskReminder } from './taskNotifications';
import { remindersAreEnabled } from '@/features/settings/reminderSync';

export function useTasks() {
  const db = useDb();
  const taskRepo = useMemo(() => createTaskRepository(db), [db]);
  const completionRepo = useMemo(() => createTaskCompletionRepository(db), [db]);
  const [progress, setProgress] = useState<TaskProgress[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [taskList, completions] = await Promise.all([taskRepo.findAll(), completionRepo.findAll()]);
      setProgress(calculateTaskStatus(taskList, completions, new Date()));
    } catch (error) {
      // Contained here so a failed read cannot escape as an unhandled
      // rejection, and logged so it does not vanish entirely. The screen
      // falls back to its empty state rather than spinning for good.
      console.error('useTasks: failed to load', error);
    } finally {
      setLoading(false);
    }
  }, [taskRepo, completionRepo]);

  // Tab screens stay mounted, so reload on focus rather than only on mount —
  // otherwise this data goes stale as soon as another screen changes it.
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  /** Cancels the old reminder (if any) and schedules a fresh one unless the series is done. */
  const syncReminder = useCallback(
    async (task: Task, nextDueDate: Date, recurrenceEnded: boolean) => {
      if (task.notificationId) {
        await cancelTaskReminder(task.notificationId);
      }
      // Respect the global reminder switch: with it off, nothing new gets
      // scheduled, or notifications would creep back in via newly added tasks.
      const wanted = !recurrenceEnded && (await remindersAreEnabled(db));
      const notificationId = wanted ? await scheduleTaskReminder(task, nextDueDate) : null;
      await taskRepo.update(task.id, { notificationId });
    },
    [taskRepo, db]
  );

  const createTask = useCallback(
    async (input: CreateTaskInput) => {
      const task = await taskRepo.create(input);
      const [status] = calculateTaskStatus([task], [], new Date());
      await syncReminder(task, status.nextDueDate, status.recurrenceEnded);
      await refresh();
    },
    [taskRepo, syncReminder, refresh]
  );

  const updateTask = useCallback(
    async (id: string, input: Partial<CreateTaskInput>) => {
      await taskRepo.update(id, input);
      const [updated, completions] = await Promise.all([
        taskRepo.findById(id),
        completionRepo.findByTaskId(id),
      ]);
      if (!updated) {
        return;
      }
      const [status] = calculateTaskStatus([updated], completions, new Date());
      await syncReminder(updated, status.nextDueDate, status.recurrenceEnded);
      await refresh();
    },
    [taskRepo, completionRepo, syncReminder, refresh]
  );

  const removeTask = useCallback(
    async (id: string) => {
      const task = await taskRepo.findById(id);
      if (task?.notificationId) {
        await cancelTaskReminder(task.notificationId);
      }
      await taskRepo.remove(id);
      await refresh();
    },
    [taskRepo, refresh]
  );

  const markComplete = useCallback(
    async (id: string) => {
      const task = await taskRepo.findById(id);
      if (!task) {
        return;
      }
      await completionRepo.create({ taskId: id, completedAt: new Date() });
      const completions = await completionRepo.findByTaskId(id);
      const [status] = calculateTaskStatus([task], completions, new Date());
      await syncReminder(task, status.nextDueDate, status.recurrenceEnded);
      await refresh();
    },
    [taskRepo, completionRepo, syncReminder, refresh]
  );

  return { progress, loading, refresh, createTask, updateTask, removeTask, markComplete };
}
