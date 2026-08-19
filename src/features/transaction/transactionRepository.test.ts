import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { runMigrations } from '../../db/migrations';
import { categories, wallets } from '../../db/schema';
import { createTransactionRepository } from './transactionRepository';

let mockUuidCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `txn-uuid-${++mockUuidCounter}`),
}));

describe('transactionRepository', () => {
  beforeEach(() => {
    mockUuidCounter = 0;
  });

  /**
   * The transactions table has real foreign keys to wallets and categories, and
   * better-sqlite3 enforces them, so every fixture needs those rows to exist.
   */
  function setup() {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    runMigrations(db);

    for (const id of ['w1', 'w2']) {
      db.insert(wallets)
        .values({ id, name: id, type: 'cash', initialBalance: 0, createdAt: new Date() })
        .run();
    }
    db.insert(categories)
      .values({ id: 'c1', name: 'Kopi', icon: 'cafe', color: '#DC2626', type: 'expense', createdAt: new Date() })
      .run();

    return createTransactionRepository(db);
  }

  const baseInput = {
    walletId: 'w1',
    categoryId: 'c1',
    type: 'expense' as const,
    amount: 25000,
    note: 'Kopi',
    occurredAt: new Date('2026-08-19T03:00:00.000Z'),
  };

  it('creates a transaction with a generated id', async () => {
    const repo = setup();

    const transaction = await repo.create(baseInput);

    expect(transaction.id).toBe('txn-uuid-1');
    expect(transaction.amount).toBe(25000);
  });

  it('lists transactions newest first', async () => {
    const repo = setup();
    await repo.create({ ...baseInput, note: 'Lama', occurredAt: new Date('2026-08-01T03:00:00.000Z') });
    await repo.create({ ...baseInput, note: 'Baru', occurredAt: new Date('2026-08-18T03:00:00.000Z') });

    const all = await repo.findAll();

    expect(all[0].note).toBe('Baru');
    expect(all[1].note).toBe('Lama');
  });

  it('finds a transaction by id', async () => {
    const repo = setup();
    const created = await repo.create(baseInput);

    const found = await repo.findById(created.id);

    expect(found?.note).toBe('Kopi');
  });

  it('updates a transaction', async () => {
    const repo = setup();
    const created = await repo.create(baseInput);

    await repo.update(created.id, { amount: 30000, note: 'Kopi Susu' });

    const updated = await repo.findById(created.id);
    expect(updated?.amount).toBe(30000);
    expect(updated?.note).toBe('Kopi Susu');
  });

  it('removes a transaction', async () => {
    const repo = setup();
    const created = await repo.create(baseInput);

    await repo.remove(created.id);

    expect(await repo.findById(created.id)).toBeUndefined();
  });

  it('nets income minus expense per wallet', async () => {
    const repo = setup();
    await repo.create({ ...baseInput, walletId: 'w1', type: 'expense', amount: 25000 });
    await repo.create({ ...baseInput, walletId: 'w1', type: 'income', amount: 100000 });
    await repo.create({ ...baseInput, walletId: 'w2', type: 'expense', amount: 5000 });

    const net = await repo.netByWallet();

    expect(net.w1).toBe(75000);
    expect(net.w2).toBe(-5000);
  });

  it('returns an empty map when there are no transactions', async () => {
    const repo = setup();

    expect(await repo.netByWallet()).toEqual({});
  });
});
