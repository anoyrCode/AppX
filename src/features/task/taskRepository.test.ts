import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { runMigrations } from '../../db/migrations';
import { taskCompletions } from '../../db/schema';
import { createTaskRepository } from './taskRepository';

let mockUuidCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `task-uuid-${++mockUuidCounter}`),
}));

describe('taskRepository', () => {
  beforeEach(() => {
    mockUuidCounter = 0;
  });

  function setup() {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    runMigrations(db);
    return { db, repo: createTaskRepository(db) };
  }

  it('creates a one-off task', async () => {
    const { repo } = setup();

    const task = await repo.create({
      title: 'Bayar internet',
      dueDate: new Date(2026, 8, 6),
      priority: 'medium',
      recurrence: 'once',
      recurrenceEndDate: null,
      maxOccurrences: null,
    });

    expect(task.id).toBe('task-uuid-1');
    expect(task.notificationId).toBeNull();
  });

  it('creates a recurring task with an end date and max occurrences', async () => {
    const { repo } = setup();

    const task = await repo.create({
      title: 'Bayar cicilan motor',
      dueDate: new Date(2026, 4, 20),
      priority: 'high',
      recurrence: 'monthly',
      recurrenceEndDate: new Date(2027, 4, 20),
      maxOccurrences: 12,
    });

    expect(task.recurrence).toBe('monthly');
    expect(task.recurrenceEndDate?.getFullYear()).toBe(2027);
    expect(task.maxOccurrences).toBe(12);
  });

  it('finds all tasks', async () => {
    const { repo } = setup();
    await repo.create({
      title: 'a',
      dueDate: new Date(),
      priority: 'low',
      recurrence: 'once',
      recurrenceEndDate: null,
      maxOccurrences: null,
    });
    await repo.create({
      title: 'b',
      dueDate: new Date(),
      priority: 'low',
      recurrence: 'once',
      recurrenceEndDate: null,
      maxOccurrences: null,
    });

    expect(await repo.findAll()).toHaveLength(2);
  });

  it('finds a task by id', async () => {
    const { repo } = setup();
    const created = await repo.create({
      title: 'Bayar internet',
      dueDate: new Date(2026, 8, 6),
      priority: 'medium',
      recurrence: 'once',
      recurrenceEndDate: null,
      maxOccurrences: null,
    });

    expect((await repo.findById(created.id))?.title).toBe('Bayar internet');
  });

  it('updates a task, including its notification id', async () => {
    const { repo } = setup();
    const created = await repo.create({
      title: 'Bayar internet',
      dueDate: new Date(2026, 8, 6),
      priority: 'medium',
      recurrence: 'once',
      recurrenceEndDate: null,
      maxOccurrences: null,
    });

    await repo.update(created.id, { priority: 'high', notificationId: 'notif-1' });

    const updated = await repo.findById(created.id);
    expect(updated?.priority).toBe('high');
    expect(updated?.notificationId).toBe('notif-1');
  });

  it('removes a task and cascades its completions', async () => {
    const { db, repo } = setup();
    const created = await repo.create({
      title: 'Bayar cicilan motor',
      dueDate: new Date(2026, 4, 20),
      priority: 'high',
      recurrence: 'monthly',
      recurrenceEndDate: null,
      maxOccurrences: null,
    });
    db.insert(taskCompletions)
      .values({ id: 'c1', taskId: created.id, completedAt: new Date(), createdAt: new Date() })
      .run();

    await repo.remove(created.id);

    expect(await repo.findById(created.id)).toBeUndefined();
    expect(db.select().from(taskCompletions).all()).toHaveLength(0);
  });
});
