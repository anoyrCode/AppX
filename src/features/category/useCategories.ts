import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useDb } from '@/db/DbProvider';
import { createBudgetRepository } from '@/features/budget/budgetRepository';
import { createTransactionRepository } from '@/features/transaction/transactionRepository';
import {
  createCategoryRepository,
  type Category,
  type CategoryType,
  type CreateCategoryInput,
} from './categoryRepository';

export function useCategories() {
  const db = useDb();
  const repo = useMemo(() => createCategoryRepository(db), [db]);
  const transactionRepo = useMemo(() => createTransactionRepository(db), [db]);
  const budgetRepo = useMemo(() => createBudgetRepository(db), [db]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const all = await repo.findAll();
      setCategories(all);
    } catch (error) {
      // Contained here so a failed read cannot escape as an unhandled
      // rejection, and logged so it does not vanish entirely. The screen
      // falls back to its empty state rather than spinning for good.
      console.error('useCategories: failed to load', error);
    } finally {
      setLoading(false);
    }
  }, [repo]);

  // Tab screens stay mounted, so reload on focus rather than only on mount —
  // otherwise this data goes stale as soon as another screen changes it.
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const createCategory = useCallback(
    async (input: CreateCategoryInput) => {
      await repo.create(input);
      await refresh();
    },
    [repo, refresh]
  );

  const updateCategory = useCallback(
    async (id: string, input: Partial<CreateCategoryInput>) => {
      // Switching expense <-> income under existing transactions or budgets
      // would leave expense entries filed under an income category (the edit
      // form then cannot offer it for them) and budgets tracking one. The form
      // always sends a type, so only an actual change is checked.
      if (input.type !== undefined) {
        const current = await repo.findById(id);
        if (current && current.type !== input.type) {
          const [transactionCount, budgetCount] = await Promise.all([
            transactionRepo.countByCategory(id),
            budgetRepo.countByCategory(id),
          ]);
          if (transactionCount > 0 || budgetCount > 0) {
            throw new Error(
              'Tipe kategori ini tidak bisa diubah karena masih dipakai transaksi atau budget.'
            );
          }
        }
      }
      await repo.update(id, input);
      await refresh();
    },
    [repo, transactionRepo, budgetRepo, refresh]
  );

  const removeCategory = useCallback(
    async (id: string) => {
      // Transactions and budgets both point at categories. Deleting one out
      // from under them would leave history labelled "Tanpa kategori" and
      // budgets tracking something that no longer exists.
      const [transactionCount, budgetCount] = await Promise.all([
        transactionRepo.countByCategory(id),
        budgetRepo.countByCategory(id),
      ]);
      if (transactionCount > 0 || budgetCount > 0) {
        throw new Error(
          'Kategori ini masih dipakai transaksi atau budget. Ubah atau hapus dulu yang memakainya.'
        );
      }
      await repo.remove(id);
      await refresh();
    },
    [repo, transactionRepo, budgetRepo, refresh]
  );

  const byType = useCallback(
    (type: CategoryType) => categories.filter((category) => category.type === type),
    [categories]
  );

  return { categories, loading, refresh, createCategory, updateCategory, removeCategory, byType };
}
