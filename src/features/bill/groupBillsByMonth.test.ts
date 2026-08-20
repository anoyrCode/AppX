import { groupBillsByMonth } from './groupBillsByMonth';
import type { BillProgress } from './calculateBillStatus';
import type { Bill } from './billRepository';

function progressItem(id: string, nextDueDate: Date): BillProgress {
  const bill: Bill = {
    id,
    name: id,
    amount: 100000,
    dueDate: nextDueDate,
    recurrence: 'once',
    recurrenceEndDate: null,
    maxPayments: null,
    notificationId: null,
    createdAt: new Date(),
  };
  return { bill, paymentsCount: 0, nextDueDate, status: 'upcoming', recurrenceEnded: false };
}

describe('groupBillsByMonth', () => {
  it('groups bills into sections by the month of their next due date', () => {
    const sections = groupBillsByMonth([
      progressItem('b1', new Date(2026, 4, 24)),
      progressItem('b2', new Date(2026, 5, 6)),
      progressItem('b3', new Date(2026, 4, 28)),
    ]);

    expect(sections).toHaveLength(2);
    expect(sections[0].data.map((entry) => entry.bill.id)).toEqual(['b1', 'b3']);
    expect(sections[1].data.map((entry) => entry.bill.id)).toEqual(['b2']);
  });

  it('sorts bills within and across sections by next due date', () => {
    const sections = groupBillsByMonth([
      progressItem('later', new Date(2026, 4, 28)),
      progressItem('earlier', new Date(2026, 4, 24)),
    ]);

    expect(sections[0].data.map((entry) => entry.bill.id)).toEqual(['earlier', 'later']);
  });

  it('returns an empty array for no bills', () => {
    expect(groupBillsByMonth([])).toEqual([]);
  });
});
