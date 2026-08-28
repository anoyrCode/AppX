import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useDb } from '@/db/DbProvider';
import { createBillPaymentRepository } from './billPaymentRepository';
import { createBillRepository, type Bill, type CreateBillInput } from './billRepository';
import { calculateBillStatus, type BillProgress } from './calculateBillStatus';
import { cancelBillReminder, scheduleBillReminder } from './billNotifications';
import { remindersAreEnabled } from '@/features/settings/reminderSync';

export function useBills() {
  const db = useDb();
  const billRepo = useMemo(() => createBillRepository(db), [db]);
  const paymentRepo = useMemo(() => createBillPaymentRepository(db), [db]);
  const [progress, setProgress] = useState<BillProgress[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [billsList, payments] = await Promise.all([billRepo.findAll(), paymentRepo.findAll()]);
      setProgress(calculateBillStatus(billsList, payments, new Date()));
    } catch (error) {
      // Contained here so a failed read cannot escape as an unhandled
      // rejection, and logged so it does not vanish entirely. The screen
      // falls back to its empty state rather than spinning for good.
      console.error('useBills: failed to load', error);
    } finally {
      setLoading(false);
    }
  }, [billRepo, paymentRepo]);

  // Tab screens stay mounted, so reload on focus rather than only on mount —
  // otherwise this data goes stale as soon as another screen changes it.
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  /** Cancels the old reminder (if any) and schedules a fresh one unless the series is done. */
  const syncReminder = useCallback(
    async (bill: Bill, nextDueDate: Date, recurrenceEnded: boolean) => {
      if (bill.notificationId) {
        await cancelBillReminder(bill.notificationId);
      }
      // Respect the global reminder switch: with it off, nothing new gets
      // scheduled, or notifications would creep back in via newly added bills.
      const wanted = !recurrenceEnded && (await remindersAreEnabled(db));
      const notificationId = wanted ? await scheduleBillReminder(bill, nextDueDate) : null;
      await billRepo.update(bill.id, { notificationId });
    },
    [billRepo, db]
  );

  const createBill = useCallback(
    async (input: CreateBillInput) => {
      const bill = await billRepo.create(input);
      const [status] = calculateBillStatus([bill], [], new Date());
      await syncReminder(bill, status.nextDueDate, status.recurrenceEnded);
      await refresh();
    },
    [billRepo, syncReminder, refresh]
  );

  const updateBill = useCallback(
    async (id: string, input: Partial<CreateBillInput>) => {
      await billRepo.update(id, input);
      const [updated, payments] = await Promise.all([billRepo.findById(id), paymentRepo.findByBillId(id)]);
      if (!updated) {
        return;
      }
      const [status] = calculateBillStatus([updated], payments, new Date());
      await syncReminder(updated, status.nextDueDate, status.recurrenceEnded);
      await refresh();
    },
    [billRepo, paymentRepo, syncReminder, refresh]
  );

  const removeBill = useCallback(
    async (id: string) => {
      const bill = await billRepo.findById(id);
      if (bill?.notificationId) {
        await cancelBillReminder(bill.notificationId);
      }
      await billRepo.remove(id);
      await refresh();
    },
    [billRepo, refresh]
  );

  const markPaid = useCallback(
    async (id: string) => {
      const bill = await billRepo.findById(id);
      if (!bill) {
        return;
      }
      await paymentRepo.create({ billId: id, paidAt: new Date() });
      const payments = await paymentRepo.findByBillId(id);
      const [status] = calculateBillStatus([bill], payments, new Date());
      await syncReminder(bill, status.nextDueDate, status.recurrenceEnded);
      await refresh();
    },
    [billRepo, paymentRepo, syncReminder, refresh]
  );

  return { progress, loading, refresh, createBill, updateBill, removeBill, markPaid };
}
