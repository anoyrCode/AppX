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

  const refresh = useCallback(async () => {
    setLoading(true);
    const transactions = await transactionRepo.findAll();
    setData(calculateStatistics(transactions, period, referenceDate));
    setLoading(false);
  }, [transactionRepo, period, referenceDate]);

  // Tab screens stay mounted, so reload on focus rather than only on mount —
  // otherwise this data goes stale as soon as another screen changes it.
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  return { data, loading, refresh };
}
