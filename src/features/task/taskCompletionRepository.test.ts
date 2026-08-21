import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { runMigrations } from '../../db/migrations';
import { tasks } from '../../db/schema';
import { createTaskCompletionRepository } from './taskCompletionRepository';

let mockUuidCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `completion-uuid-${++mockUuidCounter}`),
}));

describe('taskCompletionRepository', () => {
  beforeEach(() => {
    mockUuidCounter = 0;
  });

  function setup() {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    runMigrations(db);

    // Completions carry a foreign key to tasks, enforced by the test driver.
    for (const id of ['t1', 't2']) {
      db.insert(tasks)
        .values({
          id,
          title: id,
          dueDate: new Date(),
          priority: 'medium',
          recurrence: 'monthly',
          recurrenceEndDate: null,
          maxOccurrences: null,
          notificationId: null,
          createdAt: new Date(),
        })
        .run();
    }

    return createTaskCompletionRepository(db);
  }

  it('creates a completion for a task', async () => {
    const repo = setup();

    const completion = await repo.create({ taskId: 't1', completedAt: new Date(2026, 7, 10) });

    expect(completion.id).toBe('completion-uuid-1');
    expect(completion.taskId).toBe('t1');
  });

  it('finds all completions', async () => {
    const repo = setup();
    await repo.create({ taskId: 't1', completedAt: new Date() });
    await repo.create({ taskId: 't2', completedAt: new Date() });

    expect(await repo.findAll()).toHaveLength(2);
  });

  it('finds completions for one task only', async () => {
    const repo = setup();
    await repo.create({ taskId: 't1', completedAt: new Date() });
    await repo.create({ taskId: 't1', completedAt: new Date() });
    await repo.create({ taskId: 't2', completedAt: new Date() });

    const forT1 = await repo.findByTaskId('t1');

    expect(forT1).toHaveLength(2);
    expect(forT1.every((completion) => completion.taskId === 't1')).toBe(true);
  });
});
