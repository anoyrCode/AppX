import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useDb } from '@/db/DbProvider';
import { createTransactionRepository } from '@/features/transaction/transactionRepository';
import { calculateStatistics, type StatisticsData, type StatisticsPeriod } from './calculateStatistics';

export function useStatistics(period: StatisticsPeriod, referenceDate: Date) {
  const db = useDb();
  const transactionRepo = useMemo(() => createTransactionRepository(db), [db]);
  const [data, setData] = useState<StatisticsData | null>(null);
  const [loading, setLoading] = useState(true);

  const referenceTime = referenceDate.getTime();

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const transactions = await transactionRepo.findAll();
      setData(calculateStatistics(transactions, period, new Date(referenceTime)));
    } catch (error) {
      // Contained here so a failed read cannot escape as an unhandled
      // rejection, and logged so it does not vanish entirely. The screen
      // falls back to its empty state rather than spinning for good.
      console.error('useStatistics: failed to load', error);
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
