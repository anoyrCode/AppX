import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { runMigrations } from '../../db/migrations';
import { categories, wallets } from '../../db/schema';
import { monthKey } from '../../lib/month';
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

  describe('several transactions on the same day', () => {
    // Every entry is filed at its day's midnight, so occurredAt alone ties for
    // a whole day and SQLite hands the tie back oldest-entered first. The
    // Home screen shows the first five — the one just recorded went missing
    // as soon as a day had more than five.
    const sameDay = new Date(2026, 7, 19);

    async function enterThree(repo: ReturnType<typeof setup>) {
      for (const [index, note] of ['Pertama', 'Kedua', 'Ketiga'].entries()) {
        jest.setSystemTime(new Date(2026, 7, 19, 8, index * 10));
        await repo.create({ ...baseInput, note, occurredAt: sameDay });
      }
    }

    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('lists the most recently entered first', async () => {
      const repo = setup();
      await enterThree(repo);

      const all = await repo.findAll();

      expect(all.map((transaction) => transaction.note)).toEqual(['Ketiga', 'Kedua', 'Pertama']);
    });

    it('lists the most recently entered first within a month too', async () => {
      const repo = setup();
      await enterThree(repo);

      const month = await repo.findByMonth('2026-08');

      expect(month.map((transaction) => transaction.note)).toEqual(['Ketiga', 'Kedua', 'Pertama']);
    });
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

  describe('findByMonth', () => {
    // Local-time constructors on purpose: monthKey() groups by the device's
    // calendar month, so the boundaries under test must be local midnights too.
    it('returns only the transactions inside that calendar month', async () => {
      const repo = setup();
      await repo.create({ ...baseInput, note: 'last-of-july', occurredAt: new Date(2026, 6, 31, 23, 59, 59) });
      await repo.create({ ...baseInput, note: 'first-of-august', occurredAt: new Date(2026, 7, 1, 0, 0, 0) });
      await repo.create({ ...baseInput, note: 'mid-august', occurredAt: new Date(2026, 7, 15, 12, 0, 0) });
      await repo.create({ ...baseInput, note: 'last-of-august', occurredAt: new Date(2026, 7, 31, 23, 59, 59) });
      await repo.create({ ...baseInput, note: 'first-of-september', occurredAt: new Date(2026, 8, 1, 0, 0, 0) });

      const august = await repo.findByMonth('2026-08');

      expect(august.map((t) => t.note).sort()).toEqual(
        ['first-of-august', 'last-of-august', 'mid-august'].sort()
      );
    });

    it('lists the month newest first, like findAll', async () => {
      const repo = setup();
      await repo.create({ ...baseInput, note: 'older', occurredAt: new Date(2026, 7, 2) });
      await repo.create({ ...baseInput, note: 'newer', occurredAt: new Date(2026, 7, 20) });

      const august = await repo.findByMonth('2026-08');

      expect(august.map((t) => t.note)).toEqual(['newer', 'older']);
    });

    it('rolls over the year boundary for December', async () => {
      const repo = setup();
      await repo.create({ ...baseInput, note: 'dec', occurredAt: new Date(2026, 11, 31, 23, 59, 59) });
      await repo.create({ ...baseInput, note: 'jan', occurredAt: new Date(2027, 0, 1, 0, 0, 0) });

      const december = await repo.findByMonth('2026-12');

      expect(december.map((t) => t.note)).toEqual(['dec']);
    });

    it('returns an empty list for a month with no transactions', async () => {
      const repo = setup();
      await repo.create({ ...baseInput, occurredAt: new Date(2026, 7, 10) });

      expect(await repo.findByMonth('2026-03')).toEqual([]);
    });

    it('agrees with filtering findAll by monthKey, for every row', async () => {
      const repo = setup();
      for (let i = 0; i < 60; i++) {
        await repo.create({ ...baseInput, note: `n${i}`, occurredAt: new Date(2026, 5, 1 + i * 2, i % 24, 30) });
      }

      const all = await repo.findAll();
      for (const key of ['2026-06', '2026-07', '2026-08', '2026-09']) {
        const expected = all.filter((t) => monthKey(t.occurredAt) === key).map((t) => t.id);
        const actual = (await repo.findByMonth(key)).map((t) => t.id);
        expect(actual).toEqual(expected);
      }
    });
  });

  it('leaves out wallets that have no transactions', async () => {
    const repo = setup();
    await repo.create({ ...baseInput, walletId: 'w1', type: 'income', amount: 40000 });

    const net = await repo.netByWallet();

    expect(net).toEqual({ w1: 40000 });
    expect('w2' in net).toBe(false);
  });

  it('keeps a wallet whose income and expense cancel out, at zero', async () => {
    const repo = setup();
    await repo.create({ ...baseInput, walletId: 'w1', type: 'income', amount: 50000 });
    await repo.create({ ...baseInput, walletId: 'w1', type: 'expense', amount: 50000 });

    const net = await repo.netByWallet();

    // Present with 0, not absent: callers treat a missing key as zero either
    // way, but this pins the shape so a refactor can't change it unnoticed.
    expect(net).toEqual({ w1: 0 });
  });

  it('goes negative when a wallet only has expenses', async () => {
    const repo = setup();
    await repo.create({ ...baseInput, walletId: 'w2', type: 'expense', amount: 12000 });
    await repo.create({ ...baseInput, walletId: 'w2', type: 'expense', amount: 8000 });

    expect(await repo.netByWallet()).toEqual({ w2: -20000 });
  });

  it('sums fractional amounts without dropping the decimals', async () => {
    const repo = setup();
    await repo.create({ ...baseInput, walletId: 'w1', type: 'income', amount: 1000.5 });
    await repo.create({ ...baseInput, walletId: 'w1', type: 'expense', amount: 250.25 });

    const net = await repo.netByWallet();

    expect(net.w1).toBeCloseTo(750.25, 5);
  });

  it('nets many transactions across wallets correctly', async () => {
    const repo = setup();
    let expectedW1 = 0;
    let expectedW2 = 0;
    for (let i = 1; i <= 200; i++) {
      const type = i % 3 === 0 ? ('income' as const) : ('expense' as const);
      const walletId = i % 2 === 0 ? 'w1' : 'w2';
      const amount = i * 1000;
      const delta = type === 'income' ? amount : -amount;
      if (walletId === 'w1') expectedW1 += delta;
      else expectedW2 += delta;
      await repo.create({ ...baseInput, walletId, type, amount });
    }

    const net = await repo.netByWallet();

    expect(net.w1).toBe(expectedW1);
    expect(net.w2).toBe(expectedW2);
  });
});
