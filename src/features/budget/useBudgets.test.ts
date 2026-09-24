import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import { renderHook, act, waitFor } from '@testing-library/react-native';
import { runMigrations } from '../../db/migrations';
import { categories, wallets } from '../../db/schema';
import { createTransactionRepository } from '../transaction/transactionRepository';
import { createBudgetRepository } from './budgetRepository';
import { useBudgets } from './useBudgets';

let mockUuidCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `budget-uuid-${++mockUuidCounter}`),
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

describe('useBudgets', () => {
  beforeEach(() => {
    mockUuidCounter = 0;
    const sqlite = new Database(':memory:');
    mockDb = drizzle(sqlite);
    runMigrations(mockDb);

    mockDb
      .insert(categories)
      .values({ id: 'c1', name: 'Kopi', icon: 'cafe', color: '#DC2626', type: 'expense', createdAt: new Date() })
      .run();
    mockDb
      .insert(wallets)
      .values({ id: 'w1', name: 'Cash', type: 'cash', initialBalance: 0, createdAt: new Date() })
      .run();
  });

  it('loads budgets for the given month', async () => {
    const { result } = await renderHook(() => useBudgets('2026-08'));

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.progress).toEqual([]);
  });

  it('creates a budget and reports its progress against transactions', async () => {
    await createTransactionRepository(mockDb).create({
      walletId: 'w1',
      categoryId: 'c1',
      type: 'expense',
      amount: 90000,
      occurredAt: new Date(2026, 7, 10),
    });

    const { result } = await renderHook(() => useBudgets('2026-08'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createBudget({ categoryId: 'c1', month: '2026-08', amount: 100000 });
    });

    expect(result.current.progress).toHaveLength(1);
    expect(result.current.progress[0].spent).toBe(90000);
    expect(result.current.progress[0].status).toBe('warning');
    expect(result.current.totalBudget).toBe(100000);
    expect(result.current.totalSpent).toBe(90000);
    expect(result.current.totalRemaining).toBe(10000);
  });

  it('only counts expenses from the requested month, edges included', async () => {
    const transactionRepo = createTransactionRepository(mockDb);
    const base = { walletId: 'w1', categoryId: 'c1', type: 'expense' as const };
    await transactionRepo.create({ ...base, amount: 50000, occurredAt: new Date(2026, 6, 31, 23, 59, 59) }); // July: out
    await transactionRepo.create({ ...base, amount: 10000, occurredAt: new Date(2026, 7, 1, 0, 0, 0) }); // in
    await transactionRepo.create({ ...base, amount: 20000, occurredAt: new Date(2026, 7, 31, 23, 59, 59) }); // in
    await transactionRepo.create({ ...base, amount: 70000, occurredAt: new Date(2026, 8, 1, 0, 0, 0) }); // Sept: out
    await transactionRepo.create({ ...base, type: 'income', amount: 999999, occurredAt: new Date(2026, 7, 15) }); // income: out
    await createBudgetRepository(mockDb).create({ categoryId: 'c1', month: '2026-08', amount: 100000 });

    const { result } = await renderHook(() => useBudgets('2026-08'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.progress).toHaveLength(1);
    expect(result.current.progress[0].spent).toBe(30000);
  });

  it('recomputes progress when the month changes', async () => {
    const transactionRepo = createTransactionRepository(mockDb);
    const base = { walletId: 'w1', categoryId: 'c1', type: 'expense' as const };
    await transactionRepo.create({ ...base, amount: 30000, occurredAt: new Date(2026, 7, 10) });
    await transactionRepo.create({ ...base, amount: 70000, occurredAt: new Date(2026, 8, 10) });
    const budgetRepo = createBudgetRepository(mockDb);
    await budgetRepo.create({ categoryId: 'c1', month: '2026-08', amount: 100000 });
    await budgetRepo.create({ categoryId: 'c1', month: '2026-09', amount: 100000 });

    const { result, rerender } = await renderHook(({ month }: { month: string }) => useBudgets(month), {
      initialProps: { month: '2026-08' },
    });
    await waitFor(() => expect(result.current.progress[0]?.spent).toBe(30000));

    await rerender({ month: '2026-09' });

    await waitFor(() => expect(result.current.progress[0]?.spent).toBe(70000));
  });

  it('refuses a second budget for the same category and month', async () => {
    const { result } = await renderHook(() => useBudgets('2026-08'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createBudget({ categoryId: 'c1', month: '2026-08', amount: 100000 });
    });

    await expect(
      result.current.createBudget({ categoryId: 'c1', month: '2026-08', amount: 200000 })
    ).rejects.toThrow('Kategori ini sudah punya budget bulan ini');

    expect(result.current.progress).toHaveLength(1);
  });

  it('removes a budget', async () => {
    const { result } = await renderHook(() => useBudgets('2026-08'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createBudget({ categoryId: 'c1', month: '2026-08', amount: 100000 });
    });
    const budgetId = result.current.progress[0].budget.id;

    await act(async () => {
      await result.current.removeBudget(budgetId);
    });

    expect(result.current.progress).toHaveLength(0);
  });
});
