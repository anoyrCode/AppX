import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { runMigrations } from '../../db/migrations';
import { bills } from '../../db/schema';
import { createBillPaymentRepository } from './billPaymentRepository';

let mockUuidCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `payment-uuid-${++mockUuidCounter}`),
}));

describe('billPaymentRepository', () => {
  beforeEach(() => {
    mockUuidCounter = 0;
  });

  function setup() {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    runMigrations(db);

    // Payments carry a foreign key to bills, enforced by the test driver.
    for (const id of ['b1', 'b2']) {
      db.insert(bills)
        .values({
          id,
          name: id,
          amount: 100000,
          dueDate: new Date(),
          recurrence: 'monthly',
          recurrenceEndDate: null,
          maxPayments: null,
          notificationId: null,
          createdAt: new Date(),
        })
        .run();
    }

    return createBillPaymentRepository(db);
  }

  it('creates a payment for a bill', async () => {
    const repo = setup();

    const payment = await repo.create({ billId: 'b1', paidAt: new Date(2026, 7, 10) });

    expect(payment.id).toBe('payment-uuid-1');
    expect(payment.billId).toBe('b1');
  });

  it('finds all payments', async () => {
    const repo = setup();
    await repo.create({ billId: 'b1', paidAt: new Date() });
    await repo.create({ billId: 'b2', paidAt: new Date() });

    expect(await repo.findAll()).toHaveLength(2);
  });

  it('finds payments for one bill only', async () => {
    const repo = setup();
    await repo.create({ billId: 'b1', paidAt: new Date() });
    await repo.create({ billId: 'b1', paidAt: new Date() });
    await repo.create({ billId: 'b2', paidAt: new Date() });

    const forB1 = await repo.findByBillId('b1');

    expect(forB1).toHaveLength(2);
    expect(forB1.every((payment) => payment.billId === 'b1')).toBe(true);
  });
});
