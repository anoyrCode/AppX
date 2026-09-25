import { addDays, addMonths, startOfDay } from '@/lib/formatDate';
import type { TaskCompletion } from './taskCompletionRepository';
import type { Task, TaskRecurrence } from './taskRepository';

export type TaskStatus = 'upcoming' | 'overdue' | 'completed';

export interface TaskProgress {
  task: Task;
  completionsCount: number;
  nextDueDate: Date;
  status: TaskStatus;
  /** True once no further occurrence will ever be generated (completed once, or the recurrence's end reached). */
  recurrenceEnded: boolean;
}

/** The due date of the (0-indexed) occurrenceIndex-th cycle, counting from the task's anchor dueDate. */
export function advanceTaskDueDate(
  anchor: Date,
  recurrence: TaskRecurrence,
  occurrenceIndex: number
): Date {
  switch (recurrence) {
    case 'daily':
      return addDays(anchor, occurrenceIndex);
    case 'weekly':
      return addDays(anchor, occurrenceIndex * 7);
    case 'monthly':
      return addMonths(anchor, occurrenceIndex);
    case 'yearly':
      return addMonths(anchor, occurrenceIndex * 12);
    case 'once':
    default:
      return anchor;
  }
}

export function calculateTaskStatus(
  tasks: Task[],
  completions: TaskCompletion[],
  today: Date
): TaskProgress[] {
  return tasks.map((task) => {
    const completionsCount = completions.filter((completion) => completion.taskId === task.id).length;
    const nextDueDate = advanceTaskDueDate(task.dueDate, task.recurrence, completionsCount);

    const recurrenceEnded =
      task.recurrence === 'once'
        ? completionsCount >= 1
        : (task.recurrenceEndDate !== null &&
            nextDueDate.getTime() > task.recurrenceEndDate.getTime()) ||
          (task.maxOccurrences !== null && completionsCount >= task.maxOccurrences);

    // 'completed' means nothing more is due. A recurring task that has just
    // been done still has its next occurrence ahead, so it is upcoming (or
    // overdue) again — calling it completed would hide "Tandai Selesai" until
    // that occurrence was late.
    const status: TaskStatus = recurrenceEnded
      ? 'completed'
      : startOfDay(nextDueDate).getTime() < startOfDay(today).getTime()
        ? 'overdue'
        : 'upcoming';

    return { task, completionsCount, nextDueDate, status, recurrenceEnded };
  });
}
