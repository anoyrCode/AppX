import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useDb } from '@/db/DbProvider';
import {
  createTransactionRepository,
  type CreateTransactionInput,
  type Transaction,
} from './transactionRepository';

export function useTransactions() {
  const db = useDb();
  const repo = useMemo(() => createTransactionRepository(db), [db]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const all = await repo.findAll();
      setTransactions(all);
    } catch (error) {
      // Contained here so a failed read cannot escape as an unhandled
      // rejection, and logged so it does not vanish entirely. The screen
      // falls back to its empty state rather than spinning for good.
      console.error('useTransactions: failed to load', error);
    } finally {
      setLoading(false);
    }
  }, [repo]);

  // Tab screens stay mounted, so a plain mount effect would leave this list
  // showing stale data after a transaction is recorded elsewhere. Reloading on
  // focus keeps every screen honest when the user navigates back to it.
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const createTransaction = useCallback(
    async (input: CreateTransactionInput) => {
      await repo.create(input);
      await refresh();
    },
    [repo, refresh]
  );

  const updateTransaction = useCallback(
    async (id: string, input: Partial<CreateTransactionInput>) => {
      await repo.update(id, input);
      await refresh();
    },
    [repo, refresh]
  );

  const removeTransaction = useCallback(
    async (id: string) => {
      await repo.remove(id);
      await refresh();
    },
    [repo, refresh]
  );

  return { transactions, loading, refresh, createTransaction, updateTransaction, removeTransaction };
}
