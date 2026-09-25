import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import { renderHook, act, waitFor } from '@testing-library/react-native';
import { runMigrations } from '../../db/migrations';
import { useGoals } from './useGoals';

let mockUuidCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `goal-uuid-${++mockUuidCounter}`),
}));

let mockDb: BaseSQLiteDatabase<any, any>;
jest.mock('@/db/DbProvider', () => ({
  useDb: () => mockDb,
}));

// The hook reloads on screen focus; outside a navigator that hook would throw,
// so stand in a version that simply runs the callback like a mount effect.
jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void) => {
    require('react').useEffect(callback, [callback]);
  },
}));

describe('useGoals', () => {
  beforeEach(() => {
    mockUuidCounter = 0;
    const sqlite = new Database(':memory:');
    mockDb = drizzle(sqlite);
    runMigrations(mockDb);
  });

  it('loads no goals when there are none yet', async () => {
    const { result } = await renderHook(() => useGoals());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.progress).toEqual([]);
  });

  it('creates a goal and reports zero progress', async () => {
    const { result } = await renderHook(() => useGoals());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createGoal({
        name: 'Emergency Fund',
        targetAmount: 3000000,
        targetDate: null,
        priority: 'high',
      });
    });

    expect(result.current.progress).toHaveLength(1);
    expect(result.current.progress[0].saved).toBe(0);
    expect(result.current.progress[0].status).toBe('in_progress');
  });

  it('contributes to a goal and updates its saved amount', async () => {
    const { result } = await renderHook(() => useGoals());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createGoal({
        name: 'Emergency Fund',
        targetAmount: 3000000,
        targetDate: null,
        priority: 'high',
      });
    });
    const goalId = result.current.progress[0].goal.id;

    await act(async () => {
      await result.current.addAllocation(goalId, 1250000);
    });

    expect(result.current.progress[0].saved).toBe(1250000);
    expect(result.current.progress[0].percentUsed).toBe(42);
  });

  it('refuses a withdrawal larger than the saved amount', async () => {
    const { result } = await renderHook(() => useGoals());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createGoal({
        name: 'Vacation',
        targetAmount: 1000000,
        targetDate: null,
        priority: 'low',
      });
    });
    const goalId = result.current.progress[0].goal.id;

    await act(async () => {
      await result.current.addAllocation(goalId, 200000);
    });

    await expect(result.current.addAllocation(goalId, -300000)).rejects.toThrow(
      'Jumlah tarik melebihi saldo tersimpan goal ini'
    );
    expect(result.current.progress[0].saved).toBe(200000);
  });

  it('refuses the second of two withdrawals that together exceed the saved amount', async () => {
    // Both calls start before either has refreshed the screen's state, so a
    // check against that state lets both through and the goal goes negative.
    const { result } = await renderHook(() => useGoals());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createGoal({
        name: 'Vacation',
        targetAmount: 1000000,
        targetDate: null,
        priority: 'low',
      });
    });
    const goalId = result.current.progress[0].goal.id;
    await act(async () => {
      await result.current.addAllocation(goalId, 100000);
    });

    const { addAllocation } = result.current;
    let outcomes: PromiseSettledResult<void>[] = [];
    await act(async () => {
      outcomes = await Promise.allSettled([
        addAllocation(goalId, -60000),
        addAllocation(goalId, -60000),
      ]);
    });

    expect(outcomes.map((outcome) => outcome.status)).toEqual(['fulfilled', 'rejected']);
    expect(result.current.progress[0].saved).toBe(40000);
  });

  it('removes a goal', async () => {
    const { result } = await renderHook(() => useGoals());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createGoal({
        name: 'Vacation',
        targetAmount: 1000000,
        targetDate: null,
        priority: 'low',
      });
    });
    const goalId = result.current.progress[0].goal.id;

    await act(async () => {
      await result.current.removeGoal(goalId);
    });

    expect(result.current.progress).toHaveLength(0);
  });
});
