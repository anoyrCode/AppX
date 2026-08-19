import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { runMigrations } from '../../db/migrations';
import { createCategoryRepository } from './categoryRepository';

let mockUuidCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `cat-uuid-${++mockUuidCounter}`),
}));

describe('categoryRepository', () => {
  beforeEach(() => {
    mockUuidCounter = 0;
  });

  function setup() {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    runMigrations(db);
    return createCategoryRepository(db);
  }

  it('creates a category', async () => {
    const repo = setup();

    const category = await repo.create({ name: 'Food & Drink', icon: 'restaurant', color: '#1F9D55', type: 'expense' });

    expect(category.id).toBe('cat-uuid-1');
    expect(category.name).toBe('Food & Drink');
  });

  it('seeds default categories only once', async () => {
    const repo = setup();

    await repo.seedDefaults();
    await repo.seedDefaults();
    const all = await repo.findAll();

    expect(all).toHaveLength(10);
  });

  it('finds categories by type', async () => {
    const repo = setup();
    await repo.create({ name: 'Gaji', icon: 'cash', color: '#1F9D55', type: 'income' });
    await repo.create({ name: 'Kopi', icon: 'cafe', color: '#DC2626', type: 'expense' });

    const income = await repo.findByType('income');

    expect(income).toHaveLength(1);
    expect(income[0].name).toBe('Gaji');
  });

  it('finds a category by id', async () => {
    const repo = setup();
    const created = await repo.create({ name: 'Kopi', icon: 'cafe', color: '#DC2626', type: 'expense' });

    const found = await repo.findById(created.id);

    expect(found?.name).toBe('Kopi');
  });

  it('updates a category', async () => {
    const repo = setup();
    const created = await repo.create({ name: 'Kopi', icon: 'cafe', color: '#DC2626', type: 'expense' });

    await repo.update(created.id, { name: 'Kopi Susu', color: '#F59E0B' });

    const updated = await repo.findById(created.id);
    expect(updated?.name).toBe('Kopi Susu');
    expect(updated?.color).toBe('#F59E0B');
  });

  it('removes a category', async () => {
    const repo = setup();
    const created = await repo.create({ name: 'Kopi', icon: 'cafe', color: '#DC2626', type: 'expense' });

    await repo.remove(created.id);

    expect(await repo.findById(created.id)).toBeUndefined();
  });

  it('seeds both expense and income defaults', async () => {
    const repo = setup();

    await repo.seedDefaults();

    const expense = await repo.findByType('expense');
    const income = await repo.findByType('income');
    expect(expense).toHaveLength(7);
    expect(income).toHaveLength(3);
  });
});
