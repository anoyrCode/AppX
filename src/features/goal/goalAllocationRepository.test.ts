import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { runMigrations } from '../../db/migrations';
import { goals } from '../../db/schema';
import { createGoalAllocationRepository } from './goalAllocationRepository';

let mockUuidCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `allocation-uuid-${++mockUuidCounter}`),
}));

describe('goalAllocationRepository', () => {
  beforeEach(() => {
    mockUuidCounter = 0;
  });

  function setup() {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    runMigrations(db);

    // Allocations carry a foreign key to goals, enforced by the test driver.
    for (const id of ['g1', 'g2']) {
      db.insert(goals)
        .values({
          id,
          name: id,
          targetAmount: 1000000,
          targetDate: null,
          priority: 'medium',
          createdAt: new Date(),
        })
        .run();
    }

    return createGoalAllocationRepository(db);
  }

  it('creates an allocation for a goal', async () => {
    const repo = setup();

    const allocation = await repo.create({
      goalId: 'g1',
      amount: 100000,
      occurredAt: new Date(2026, 7, 10),
    });

    expect(allocation.id).toBe('allocation-uuid-1');
    expect(allocation.amount).toBe(100000);
  });

  it('finds all allocations', async () => {
    const repo = setup();
    await repo.create({ goalId: 'g1', amount: 100000, occurredAt: new Date() });
    await repo.create({ goalId: 'g2', amount: 50000, occurredAt: new Date() });

    expect(await repo.findAll()).toHaveLength(2);
  });

  it('finds allocations for one goal only', async () => {
    const repo = setup();
    await repo.create({ goalId: 'g1', amount: 100000, occurredAt: new Date() });
    await repo.create({ goalId: 'g1', amount: -20000, occurredAt: new Date() });
    await repo.create({ goalId: 'g2', amount: 50000, occurredAt: new Date() });

    const forG1 = await repo.findByGoalId('g1');

    expect(forG1).toHaveLength(2);
    expect(forG1.every((allocation) => allocation.goalId === 'g1')).toBe(true);
  });
});
