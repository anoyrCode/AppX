import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useDb } from '@/db/DbProvider';
import { createTransactionRepository } from '@/features/transaction/transactionRepository';
import { createBudgetRepository, type Budget, type CreateBudgetInput } from './budgetRepository';
import { calculateBudgetProgress, type BudgetProgress } from './calculateBudgetProgress';

export function useBudgets(month: string) {
  const db = useDb();
  const budgetRepo = useMemo(() => createBudgetRepository(db), [db]);
  const transactionRepo = useMemo(() => createTransactionRepository(db), [db]);
  const [progress, setProgress] = useState<BudgetProgress[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      // Only this month's transactions can count towards this month's budgets,
      // so don't load the whole history to find out.
      const [monthBudgets, transactions] = await Promise.all([
        budgetRepo.findByMonth(month),
        transactionRepo.findByMonth(month),
      ]);
      setBudgets(monthBudgets);
      setProgress(calculateBudgetProgress(monthBudgets, transactions, month));
    } catch (error) {
      // Contained here so a failed read cannot escape as an unhandled
      // rejection, and logged so it does not vanish entirely. The screen
      // falls back to its empty state rather than spinning for good.
      console.error('useBudgets: failed to load', error);
    } finally {
      setLoading(false);
    }
  }, [budgetRepo, transactionRepo, month]);

  // Tab screens stay mounted, so reload on focus rather than only on mount —
  // otherwise this data goes stale as soon as another screen changes it.
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const createBudget = useCallback(
    async (input: CreateBudgetInput) => {
      if (await budgetRepo.existsForCategory(input.categoryId, input.month)) {
        throw new Error('Kategori ini sudah punya budget bulan ini');
      }
      await budgetRepo.create(input);
      await refresh();
    },
    [budgetRepo, refresh]
  );

  const updateBudget = useCallback(
    async (id: string, input: Partial<CreateBudgetInput>) => {
      await budgetRepo.update(id, input);
      await refresh();
    },
    [budgetRepo, refresh]
  );

  const removeBudget = useCallback(
    async (id: string) => {
      await budgetRepo.remove(id);
      await refresh();
    },
    [budgetRepo, refresh]
  );

  const isCategoryBudgeted = useCallback(
    (categoryId: string) => budgets.some((budget) => budget.categoryId === categoryId),
    [budgets]
  );

  const totals = useMemo(() => {
    const totalBudget = progress.reduce((sum, item) => sum + item.budget.amount, 0);
    const totalSpent = progress.reduce((sum, item) => sum + item.spent, 0);
    return { totalBudget, totalSpent, totalRemaining: totalBudget - totalSpent };
  }, [progress]);

  return {
    progress,
    budgets,
    loading,
    ...totals,
    refresh,
    createBudget,
    updateBudget,
    removeBudget,
    isCategoryBudgeted,
  };
}
