import { addDays, addMonths, startOfDay } from '@/lib/formatDate';
import type { BillPayment } from './billPaymentRepository';
import type { Bill, BillRecurrence } from './billRepository';

export type BillStatus = 'upcoming' | 'paid' | 'overdue';

export interface BillProgress {
  bill: Bill;
  paymentsCount: number;
  nextDueDate: Date;
  status: BillStatus;
  /** True once no further occurrence will ever be generated (paid once, or the recurrence's end reached). */
  recurrenceEnded: boolean;
}

/** The due date of the (0-indexed) occurrenceIndex-th cycle, counting from the bill's anchor dueDate. */
export function advanceDueDate(
  anchor: Date,
  recurrence: BillRecurrence,
  occurrenceIndex: number
): Date {
  switch (recurrence) {
    case 'daily':
      return addDays(anchor, occurrenceIndex);
    case 'weekly':
      return addDays(anchor, occurrenceIndex * 7);
    case 'monthly':
      return addMonths(anchor, occurrenceIndex);
    case 'yearly':
      return addMonths(anchor, occurrenceIndex * 12);
    case 'once':
    default:
      return anchor;
  }
}

export function calculateBillStatus(
  bills: Bill[],
  payments: BillPayment[],
  today: Date
): BillProgress[] {
  return bills.map((bill) => {
    const paymentsCount = payments.filter((payment) => payment.billId === bill.id).length;
    const nextDueDate = advanceDueDate(bill.dueDate, bill.recurrence, paymentsCount);

    const recurrenceEnded =
      bill.recurrence === 'once'
        ? paymentsCount >= 1
        : (bill.recurrenceEndDate !== null &&
            nextDueDate.getTime() > bill.recurrenceEndDate.getTime()) ||
          (bill.maxPayments !== null && paymentsCount >= bill.maxPayments);

    // 'paid' means nothing more is owed. A recurring bill that has just been
    // paid still owes its next cycle, so it is upcoming (or overdue) again —
    // calling it paid would hide "Tandai Lunas" until that cycle was late.
    const status: BillStatus = recurrenceEnded
      ? 'paid'
      : startOfDay(nextDueDate).getTime() < startOfDay(today).getTime()
        ? 'overdue'
        : 'upcoming';

    return { bill, paymentsCount, nextDueDate, status, recurrenceEnded };
  });
}
