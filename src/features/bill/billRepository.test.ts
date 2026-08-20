import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { runMigrations } from '../../db/migrations';
import { billPayments } from '../../db/schema';
import { createBillRepository } from './billRepository';

let mockUuidCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `bill-uuid-${++mockUuidCounter}`),
}));

describe('billRepository', () => {
  beforeEach(() => {
    mockUuidCounter = 0;
  });

  function setup() {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    runMigrations(db);
    return { db, repo: createBillRepository(db) };
  }

  it('creates a one-off bill', async () => {
    const { repo } = setup();

    const bill = await repo.create({
      name: 'Air PDAM',
      amount: 20000,
      dueDate: new Date(2026, 8, 6),
      recurrence: 'once',
      recurrenceEndDate: null,
      maxPayments: null,
    });

    expect(bill.id).toBe('bill-uuid-1');
    expect(bill.notificationId).toBeNull();
  });

  it('creates a recurring bill with an end date and max payments', async () => {
    const { repo } = setup();

    const bill = await repo.create({
      name: 'Cicilan Motor',
      amount: 1500000,
      dueDate: new Date(2026, 4, 28),
      recurrence: 'monthly',
      recurrenceEndDate: new Date(2027, 4, 28),
      maxPayments: 6,
    });

    expect(bill.recurrence).toBe('monthly');
    expect(bill.recurrenceEndDate?.getFullYear()).toBe(2027);
    expect(bill.maxPayments).toBe(6);
  });

  it('finds all bills', async () => {
    const { repo } = setup();
    await repo.create({
      name: 'a',
      amount: 1,
      dueDate: new Date(),
      recurrence: 'once',
      recurrenceEndDate: null,
      maxPayments: null,
    });
    await repo.create({
      name: 'b',
      amount: 1,
      dueDate: new Date(),
      recurrence: 'once',
      recurrenceEndDate: null,
      maxPayments: null,
    });

    expect(await repo.findAll()).toHaveLength(2);
  });

  it('finds a bill by id', async () => {
    const { repo } = setup();
    const created = await repo.create({
      name: 'Air PDAM',
      amount: 20000,
      dueDate: new Date(2026, 8, 6),
      recurrence: 'once',
      recurrenceEndDate: null,
      maxPayments: null,
    });

    expect((await repo.findById(created.id))?.name).toBe('Air PDAM');
  });

  it('updates a bill, including its notification id', async () => {
    const { repo } = setup();
    const created = await repo.create({
      name: 'Air PDAM',
      amount: 20000,
      dueDate: new Date(2026, 8, 6),
      recurrence: 'once',
      recurrenceEndDate: null,
      maxPayments: null,
    });

    await repo.update(created.id, { amount: 25000, notificationId: 'notif-1' });

    const updated = await repo.findById(created.id);
    expect(updated?.amount).toBe(25000);
    expect(updated?.notificationId).toBe('notif-1');
  });

  it('removes a bill and cascades its payments', async () => {
    const { db, repo } = setup();
    const created = await repo.create({
      name: 'Cicilan Motor',
      amount: 1500000,
      dueDate: new Date(2026, 4, 28),
      recurrence: 'monthly',
      recurrenceEndDate: null,
      maxPayments: null,
    });
    db.insert(billPayments)
      .values({ id: 'p1', billId: created.id, paidAt: new Date(), createdAt: new Date() })
      .run();

    await repo.remove(created.id);

    expect(await repo.findById(created.id)).toBeUndefined();
    expect(db.select().from(billPayments).all()).toHaveLength(0);
  });
});
