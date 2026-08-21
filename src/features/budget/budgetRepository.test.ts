import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { runMigrations } from '../../db/migrations';
import { categories } from '../../db/schema';
import { createBudgetRepository } from './budgetRepository';

let mockUuidCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `budget-uuid-${++mockUuidCounter}`),
}));

describe('budgetRepository', () => {
  beforeEach(() => {
    mockUuidCounter = 0;
  });

  function setup() {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    runMigrations(db);

    // Budgets carry a foreign key to categories, enforced by the test driver.
    for (const id of ['c1', 'c2']) {
      db.insert(categories)
        .values({ id, name: id, icon: 'cafe', color: '#DC2626', type: 'expense', createdAt: new Date() })
        .run();
    }

    return createBudgetRepository(db);
  }

  it('creates a budget for a category and month', async () => {
    const repo = setup();

    const budget = await repo.create({ categoryId: 'c1', month: '2026-08', amount: 600000 });

    expect(budget.id).toBe('budget-uuid-1');
    expect(budget.amount).toBe(600000);
  });

  it('finds all budgets across every month', async () => {
    const repo = setup();
    await repo.create({ categoryId: 'c1', month: '2026-08', amount: 600000 });
    await repo.create({ categoryId: 'c2', month: '2026-07', amount: 300000 });

    expect(await repo.findAll()).toHaveLength(2);
  });

  it('finds budgets for one month only', async () => {
    const repo = setup();
    await repo.create({ categoryId: 'c1', month: '2026-08', amount: 600000 });
    await repo.create({ categoryId: 'c2', month: '2026-07', amount: 300000 });

    const august = await repo.findByMonth('2026-08');

    expect(august).toHaveLength(1);
    expect(august[0].categoryId).toBe('c1');
  });

  it('finds a budget by id', async () => {
    const repo = setup();
    const created = await repo.create({ categoryId: 'c1', month: '2026-08', amount: 600000 });

    expect((await repo.findById(created.id))?.amount).toBe(600000);
  });

  it('updates a budget amount', async () => {
    const repo = setup();
    const created = await repo.create({ categoryId: 'c1', month: '2026-08', amount: 600000 });

    await repo.update(created.id, { amount: 750000 });

    expect((await repo.findById(created.id))?.amount).toBe(750000);
  });

  it('removes a budget', async () => {
    const repo = setup();
    const created = await repo.create({ categoryId: 'c1', month: '2026-08', amount: 600000 });

    await repo.remove(created.id);

    expect(await repo.findById(created.id)).toBeUndefined();
  });

  it('reports whether a category already has a budget that month', async () => {
    const repo = setup();
    await repo.create({ categoryId: 'c1', month: '2026-08', amount: 600000 });

    expect(await repo.existsForCategory('c1', '2026-08')).toBe(true);
    expect(await repo.existsForCategory('c1', '2026-09')).toBe(false);
    expect(await repo.existsForCategory('c2', '2026-08')).toBe(false);
  });
});
