import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useDb } from '@/db/DbProvider';
import { createGoalAllocationRepository } from './goalAllocationRepository';
import { createGoalRepository, type CreateGoalInput } from './goalRepository';
import { calculateGoalProgress, type GoalProgress } from './calculateGoalProgress';

export function useGoals() {
  const db = useDb();
  const goalRepo = useMemo(() => createGoalRepository(db), [db]);
  const allocationRepo = useMemo(() => createGoalAllocationRepository(db), [db]);
  const [progress, setProgress] = useState<GoalProgress[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [goals, allocations] = await Promise.all([goalRepo.findAll(), allocationRepo.findAll()]);
      setProgress(calculateGoalProgress(goals, allocations));
    } catch (error) {
      // Contained here so a failed read cannot escape as an unhandled
      // rejection, and logged so it does not vanish entirely. The screen
      // falls back to its empty state rather than spinning for good.
      console.error('useGoals: failed to load', error);
    } finally {
      setLoading(false);
    }
  }, [goalRepo, allocationRepo]);

  // Tab screens stay mounted, so reload on focus rather than only on mount —
  // otherwise this data goes stale as soon as another screen changes it.
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const createGoal = useCallback(
    async (input: CreateGoalInput) => {
      await goalRepo.create(input);
      await refresh();
    },
    [goalRepo, refresh]
  );

  const updateGoal = useCallback(
    async (id: string, input: Partial<CreateGoalInput>) => {
      await goalRepo.update(id, input);
      await refresh();
    },
    [goalRepo, refresh]
  );

  const removeGoal = useCallback(
    async (id: string) => {
      await goalRepo.remove(id);
      await refresh();
    },
    [goalRepo, refresh]
  );

  /** amount positif = setor, negatif = tarik. Penarikan tidak boleh melebihi saved. */
  const addAllocation = useCallback(
    async (goalId: string, amount: number) => {
      const current = progress.find((entry) => entry.goal.id === goalId);
      if (amount < 0 && current && Math.abs(amount) > current.saved) {
        throw new Error('Jumlah tarik melebihi saldo tersimpan goal ini');
      }
      await allocationRepo.create({ goalId, amount, occurredAt: new Date() });
      await refresh();
    },
    [allocationRepo, progress, refresh]
  );

  return { progress, loading, refresh, createGoal, updateGoal, removeGoal, addAllocation };
}
