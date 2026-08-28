import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useDb } from '@/db/DbProvider';
import { createTransactionRepository } from '@/features/transaction/transactionRepository';
import { calculateReportData, type ReportData, type ReportPeriod } from './calculateReportData';

export function useReportData(period: ReportPeriod, referenceDate: Date) {
  const db = useDb();
  const transactionRepo = useMemo(() => createTransactionRepository(db), [db]);
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  // Depend on the primitive time value, not the Date object's identity — a
  // caller passing `new Date()` fresh on every render would otherwise get a
  // new `refresh` every render, re-firing useFocusEffect in an infinite loop
  // (this bit Tahap 8's equivalent hook; fixed here from the start).
  const referenceTime = referenceDate.getTime();

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const transactions = await transactionRepo.findAll();
      setData(calculateReportData(transactions, period, new Date(referenceTime)));
    } catch (error) {
      // Contained here so a failed read cannot escape as an unhandled
      // rejection, and logged so it does not vanish entirely. The screen
      // falls back to its empty state rather than spinning for good.
      console.error('useReportData: failed to load', error);
    } finally {
      setLoading(false);
    }
  }, [transactionRepo, period, referenceTime]);

  // Tab screens stay mounted, so reload on focus rather than only on mount —
  // otherwise this data goes stale as soon as another screen changes it.
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  return { data, loading, refresh };
}
