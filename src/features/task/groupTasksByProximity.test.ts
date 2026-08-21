import { groupTasksByProximity } from './groupTasksByProximity';
import type { TaskProgress } from './calculateTaskStatus';
import type { Task } from './taskRepository';

function progressItem(id: string, nextDueDate: Date): TaskProgress {
  const task: Task = {
    id,
    title: id,
    dueDate: nextDueDate,
    priority: 'medium',
    recurrence: 'once',
    recurrenceEndDate: null,
    maxOccurrences: null,
    notificationId: null,
    createdAt: new Date(),
  };
  return { task, completionsCount: 0, nextDueDate, status: 'upcoming', recurrenceEnded: false };
}

describe('groupTasksByProximity', () => {
  it('buckets an overdue and a today task into "Hari Ini"', () => {
    const today = new Date(2026, 7, 10);
    const sections = groupTasksByProximity(
      [progressItem('overdue', new Date(2026, 7, 5)), progressItem('today', new Date(2026, 7, 10))],
      today
    );

    expect(sections[0].title).toBe('Hari Ini');
    expect(sections[0].data.map((entry) => entry.task.id)).toEqual(['overdue', 'today']);
  });

  it('buckets a task 1-6 days out into "Minggu Ini"', () => {
    const today = new Date(2026, 7, 10);
    const sections = groupTasksByProximity([progressItem('soon', new Date(2026, 7, 14))], today);

    expect(sections).toHaveLength(1);
    expect(sections[0].title).toBe('Minggu Ini');
  });

  it('buckets a task 7+ days out into "Nanti"', () => {
    const today = new Date(2026, 7, 10);
    const sections = groupTasksByProximity([progressItem('later', new Date(2026, 7, 20))], today);

    expect(sections).toHaveLength(1);
    expect(sections[0].title).toBe('Nanti');
  });

  it('sorts tasks within and across sections by next due date, and omits empty sections', () => {
    const today = new Date(2026, 7, 10);
    const sections = groupTasksByProximity(
      [
        progressItem('later', new Date(2026, 7, 25)),
        progressItem('today-b', new Date(2026, 7, 10)),
        progressItem('today-a', new Date(2026, 7, 9)),
      ],
      today
    );

    expect(sections.map((section) => section.title)).toEqual(['Hari Ini', 'Nanti']);
    expect(sections[0].data.map((entry) => entry.task.id)).toEqual(['today-a', 'today-b']);
  });

  it('returns an empty array for no tasks', () => {
    expect(groupTasksByProximity([], new Date())).toEqual([]);
  });
});
