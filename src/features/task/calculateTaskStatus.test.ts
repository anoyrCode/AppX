import { advanceTaskDueDate, calculateTaskStatus } from './calculateTaskStatus';
import type { Task } from './taskRepository';
import type { TaskCompletion } from './taskCompletionRepository';

function task(overrides: Partial<Task>): Task {
  return {
    id: 't1',
    title: 'Task',
    dueDate: new Date(2026, 7, 1),
    priority: 'medium',
    recurrence: 'monthly',
    recurrenceEndDate: null,
    maxOccurrences: null,
    notificationId: null,
    createdAt: new Date(),
    ...overrides,
  };
}

function completion(overrides: Partial<TaskCompletion>): TaskCompletion {
  return {
    id: 'c1',
    taskId: 't1',
    completedAt: new Date(),
    createdAt: new Date(),
    ...overrides,
  };
}

describe('advanceTaskDueDate', () => {
  it('keeps a one-off task anchored regardless of occurrence index', () => {
    const anchor = new Date(2026, 7, 1);
    expect(advanceTaskDueDate(anchor, 'once', 5).getTime()).toBe(anchor.getTime());
  });

  it('steps daily tasks by whole days', () => {
    const result = advanceTaskDueDate(new Date(2026, 7, 1), 'daily', 3);
    expect(result.getDate()).toBe(4);
  });

  it('steps weekly tasks by seven days', () => {
    const result = advanceTaskDueDate(new Date(2026, 7, 1), 'weekly', 2);
    expect(result.getDate()).toBe(15);
  });

  it('steps yearly tasks by twelve months', () => {
    const result = advanceTaskDueDate(new Date(2026, 7, 1), 'yearly', 2);
    expect(result.getFullYear()).toBe(2028);
    expect(result.getMonth()).toBe(7);
  });
});

describe('calculateTaskStatus', () => {
  it('reports upcoming for an incomplete task due in the future', () => {
    const [progress] = calculateTaskStatus(
      [task({ dueDate: new Date(2026, 7, 20) })],
      [],
      new Date(2026, 7, 10)
    );

    expect(progress.status).toBe('upcoming');
    expect(progress.completionsCount).toBe(0);
  });

  it('reports overdue for an incomplete task past its due date', () => {
    const [progress] = calculateTaskStatus(
      [task({ dueDate: new Date(2026, 7, 1) })],
      [],
      new Date(2026, 7, 10)
    );

    expect(progress.status).toBe('overdue');
  });

  it('does not report overdue for a task due later today, even in the afternoon', () => {
    // Tasks are saved with the time zeroed (startOfDay), but "today" comes
    // from the wall clock — a same-day due date must not read as overdue
    // just because the current time of day is past midnight.
    const [progress] = calculateTaskStatus(
      [task({ dueDate: new Date(2026, 7, 10, 0, 0, 0) })],
      [],
      new Date(2026, 7, 10, 14, 32, 0)
    );

    expect(progress.status).toBe('upcoming');
  });

  // Only the cycle that was just settled is done; the next one is still
  // owed. Reporting it as 'completed' hid the action button until it went
  // overdue, and kept it out of the Upcoming list in between.
  it('reports the next cycle as upcoming once a recurring task is finished', () => {
    const [progress] = calculateTaskStatus(
      [task({ dueDate: new Date(2026, 7, 1), recurrence: 'monthly' })],
      [completion({})],
      new Date(2026, 7, 15)
    );

    expect(progress.status).toBe('upcoming');
    expect(progress.nextDueDate.getMonth()).toBe(8);
    expect(progress.recurrenceEnded).toBe(false);
  });

  it('reports overdue again once a recurring task misses its next cycle', () => {
    const [progress] = calculateTaskStatus(
      [task({ dueDate: new Date(2026, 7, 1), recurrence: 'monthly' })],
      [completion({})],
      new Date(2026, 9, 1)
    );

    expect(progress.status).toBe('overdue');
  });

  it('keeps a completed one-off task completed, never overdue, no matter how long ago it was due', () => {
    const [progress] = calculateTaskStatus(
      [task({ dueDate: new Date(2020, 0, 1), recurrence: 'once' })],
      [completion({})],
      new Date(2026, 7, 10)
    );

    expect(progress.status).toBe('completed');
    expect(progress.recurrenceEnded).toBe(true);
  });

  it('ends recurrence once max occurrences is reached', () => {
    const [progress] = calculateTaskStatus(
      [task({ dueDate: new Date(2026, 0, 1), recurrence: 'monthly', maxOccurrences: 2 })],
      [completion({}), completion({})],
      new Date(2026, 7, 10)
    );

    expect(progress.recurrenceEnded).toBe(true);
    expect(progress.status).toBe('completed');
  });

  it('ends recurrence once the next cycle would fall after the end date', () => {
    const [progress] = calculateTaskStatus(
      [
        task({
          dueDate: new Date(2026, 0, 1),
          recurrence: 'monthly',
          recurrenceEndDate: new Date(2026, 0, 15),
        }),
      ],
      [completion({})],
      new Date(2026, 7, 10)
    );

    expect(progress.recurrenceEnded).toBe(true);
    expect(progress.status).toBe('completed');
  });
});
