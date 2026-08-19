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

    expect(all).toHaveLength(7);
  });
});
