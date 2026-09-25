import { advanceDueDate, calculateBillStatus } from './calculateBillStatus';
import type { Bill } from './billRepository';
import type { BillPayment } from './billPaymentRepository';

function bill(overrides: Partial<Bill>): Bill {
  return {
    id: 'b1',
    name: 'Bill',
    amount: 100000,
    dueDate: new Date(2026, 7, 1),
    recurrence: 'monthly',
    recurrenceEndDate: null,
    maxPayments: null,
    notificationId: null,
    createdAt: new Date(),
    ...overrides,
  };
}

function payment(overrides: Partial<BillPayment>): BillPayment {
  return {
    id: 'p1',
    billId: 'b1',
    paidAt: new Date(),
    createdAt: new Date(),
    ...overrides,
  };
}

describe('advanceDueDate', () => {
  it('keeps a one-off bill anchored regardless of occurrence index', () => {
    const anchor = new Date(2026, 7, 1);
    expect(advanceDueDate(anchor, 'once', 5).getTime()).toBe(anchor.getTime());
  });

  it('steps daily bills by whole days', () => {
    const result = advanceDueDate(new Date(2026, 7, 1), 'daily', 3);
    expect(result.getDate()).toBe(4);
  });

  it('steps weekly bills by seven days', () => {
    const result = advanceDueDate(new Date(2026, 7, 1), 'weekly', 2);
    expect(result.getDate()).toBe(15);
  });

  it('steps yearly bills by twelve months', () => {
    const result = advanceDueDate(new Date(2026, 7, 1), 'yearly', 2);
    expect(result.getFullYear()).toBe(2028);
    expect(result.getMonth()).toBe(7);
  });
});

describe('calculateBillStatus', () => {
  it('reports upcoming for an unpaid bill due in the future', () => {
    const [progress] = calculateBillStatus(
      [bill({ dueDate: new Date(2026, 7, 20) })],
      [],
      new Date(2026, 7, 10)
    );

    expect(progress.status).toBe('upcoming');
    expect(progress.paymentsCount).toBe(0);
  });

  it('reports overdue for an unpaid bill past its due date', () => {
    const [progress] = calculateBillStatus(
      [bill({ dueDate: new Date(2026, 7, 1) })],
      [],
      new Date(2026, 7, 10)
    );

    expect(progress.status).toBe('overdue');
  });

  it('does not report overdue for a bill due later today, even in the afternoon', () => {
    // Bills are saved with the time zeroed (startOfDay), but "today" comes
    // from the wall clock — a same-day due date must not read as overdue
    // just because the current time of day is past midnight.
    const [progress] = calculateBillStatus(
      [bill({ dueDate: new Date(2026, 7, 10, 0, 0, 0) })],
      [],
      new Date(2026, 7, 10, 14, 32, 0)
    );

    expect(progress.status).toBe('upcoming');
  });

  // Only the cycle that was just settled is done; the next one is still
  // owed. Reporting it as 'paid' hid the action button until it went
  // overdue, and kept it out of the Upcoming list in between.
  it('reports the next cycle as upcoming once a recurring bill is paid', () => {
    const [progress] = calculateBillStatus(
      [bill({ dueDate: new Date(2026, 7, 1), recurrence: 'monthly' })],
      [payment({})],
      new Date(2026, 7, 15)
    );

    expect(progress.status).toBe('upcoming');
    expect(progress.nextDueDate.getMonth()).toBe(8);
    expect(progress.recurrenceEnded).toBe(false);
  });

  it('reports overdue again once a recurring bill misses its next cycle', () => {
    const [progress] = calculateBillStatus(
      [bill({ dueDate: new Date(2026, 7, 1), recurrence: 'monthly' })],
      [payment({})],
      new Date(2026, 9, 1)
    );

    expect(progress.status).toBe('overdue');
  });

  it('keeps a paid one-off bill paid, never overdue, no matter how long ago it was due', () => {
    const [progress] = calculateBillStatus(
      [bill({ dueDate: new Date(2020, 0, 1), recurrence: 'once' })],
      [payment({})],
      new Date(2026, 7, 10)
    );

    expect(progress.status).toBe('paid');
    expect(progress.recurrenceEnded).toBe(true);
  });

  it('ends recurrence once max payments is reached', () => {
    const [progress] = calculateBillStatus(
      [bill({ dueDate: new Date(2026, 0, 1), recurrence: 'monthly', maxPayments: 2 })],
      [payment({}), payment({})],
      new Date(2026, 7, 10)
    );

    expect(progress.recurrenceEnded).toBe(true);
    expect(progress.status).toBe('paid');
  });

  it('ends recurrence once the next cycle would fall after the end date', () => {
    const [progress] = calculateBillStatus(
      [
        bill({
          dueDate: new Date(2026, 0, 1),
          recurrence: 'monthly',
          recurrenceEndDate: new Date(2026, 0, 15),
        }),
      ],
      [payment({})],
      new Date(2026, 7, 10)
    );

    expect(progress.recurrenceEnded).toBe(true);
    expect(progress.status).toBe('paid');
  });
});
