import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { runMigrations } from '../../db/migrations';
import { goalAllocations } from '../../db/schema';
import { createGoalRepository } from './goalRepository';

let mockUuidCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `goal-uuid-${++mockUuidCounter}`),
}));

describe('goalRepository', () => {
  beforeEach(() => {
    mockUuidCounter = 0;
  });

  function setup() {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    runMigrations(db);
    return { db, repo: createGoalRepository(db) };
  }

  it('creates a goal with a target amount and priority', async () => {
    const { repo } = setup();

    const goal = await repo.create({
      name: 'Emergency Fund',
      targetAmount: 3000000,
      targetDate: null,
      priority: 'high',
    });

    expect(goal.id).toBe('goal-uuid-1');
    expect(goal.name).toBe('Emergency Fund');
    expect(goal.targetDate).toBeNull();
  });

  it('creates a goal with a target date', async () => {
    const { repo } = setup();
    const targetDate = new Date(2026, 11, 31);

    const goal = await repo.create({
      name: 'Vacation',
      targetAmount: 1000000,
      targetDate,
      priority: 'low',
    });

    expect(goal.targetDate?.getTime()).toBe(targetDate.getTime());
  });

  it('finds all goals', async () => {
    const { repo } = setup();
    await repo.create({ name: 'Vacation', targetAmount: 1000000, targetDate: null, priority: 'low' });
    await repo.create({
      name: 'New Laptop',
      targetAmount: 1500000,
      targetDate: null,
      priority: 'medium',
    });

    expect(await repo.findAll()).toHaveLength(2);
  });

  it('finds a goal by id', async () => {
    const { repo } = setup();
    const created = await repo.create({
      name: 'Vacation',
      targetAmount: 1000000,
      targetDate: null,
      priority: 'low',
    });

    expect((await repo.findById(created.id))?.name).toBe('Vacation');
  });

  it('updates a goal', async () => {
    const { repo } = setup();
    const created = await repo.create({
      name: 'Vacation',
      targetAmount: 1000000,
      targetDate: null,
      priority: 'low',
    });

    await repo.update(created.id, { targetAmount: 1200000, priority: 'high' });

    const updated = await repo.findById(created.id);
    expect(updated?.targetAmount).toBe(1200000);
    expect(updated?.priority).toBe('high');
  });

  it('removes a goal and cascades its allocations', async () => {
    const { db, repo } = setup();
    const created = await repo.create({
      name: 'Vacation',
      targetAmount: 1000000,
      targetDate: null,
      priority: 'low',
    });
    db.insert(goalAllocations)
      .values({ id: 'a1', goalId: created.id, amount: 200000, occurredAt: new Date(), createdAt: new Date() })
      .run();

    await repo.remove(created.id);

    expect(await repo.findById(created.id)).toBeUndefined();
    expect(db.select().from(goalAllocations).all()).toHaveLength(0);
  });
});
