import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import { renderHook, act, waitFor } from '@testing-library/react-native';
import { runMigrations } from '../../db/migrations';
import { categories, wallets } from '../../db/schema';
import { createTransactionRepository } from '../transaction/transactionRepository';
import { useStatistics } from './useStatistics';

let mockUuidCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `tx-uuid-${++mockUuidCounter}`),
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

describe('useStatistics', () => {
  beforeEach(() => {
    mockUuidCounter = 0;
    const sqlite = new Database(':memory:');
    mockDb = drizzle(sqlite);
    runMigrations(mockDb);

    mockDb
      .insert(categories)
      .values({ id: 'c1', name: 'Food', icon: 'cafe', color: '#DC2626', type: 'expense', createdAt: new Date() })
      .run();
    mockDb
      .insert(wallets)
      .values({ id: 'w1', name: 'Cash', type: 'cash', initialBalance: 0, createdAt: new Date() })
      .run();
  });

  it('loads statistics for the given period and reference date', async () => {
    await createTransactionRepository(mockDb).create({
      walletId: 'w1',
      categoryId: 'c1',
      type: 'expense',
      amount: 50000,
      occurredAt: new Date(2026, 4, 10),
    });

    const referenceDate = new Date(2026, 4, 15);
    const { result } = await renderHook(() => useStatistics('month', referenceDate));

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.data?.expense).toBe(50000);
    expect(result.current.data?.periodLabel).toBe('Mei 2026');
  });

  it('reloads when the period or reference date changes', async () => {
    await createTransactionRepository(mockDb).create({
      walletId: 'w1',
      categoryId: 'c1',
      type: 'expense',
      amount: 50000,
      occurredAt: new Date(2026, 4, 10),
    });

    const { result, rerender } = await renderHook(
      ({ period, date }: { period: 'week' | 'month' | 'year'; date: Date }) => useStatistics(period, date),
      { initialProps: { period: 'month', date: new Date(2026, 4, 15) } }
    );
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data?.expense).toBe(50000);

    await rerender({ period: 'month', date: new Date(2026, 5, 15) });

    await waitFor(() => expect(result.current.data?.expense).toBe(0));
  });

  it(
    'settles without looping when the caller passes a freshly-constructed Date every render',
    async () => {
      // Regression test: a caller building `new Date()` inline on every render
      // (rather than hoisting/memoizing it) used to get a new `refresh`
      // identity every render because the hook depended on `referenceDate` by
      // object identity, not value — which re-fired useFocusEffect's `[refresh]`
      // dep and looped renders forever. Depending on referenceDate.getTime()
      // instead closes the hazard. If this hangs/times out, the bug is back.
      //
      // A correctly-converging run still does several renders' worth of real
      // SQLite queries in series; under full-suite parallel-worker contention
      // that can occasionally outrun the suite's default 15s timeout even
      // though nothing is actually looping (isolated runs settle in <1s) —
      // give this one test more headroom rather than the whole suite.
      const { result } = await renderHook(() => useStatistics('month', new Date()));

      await waitFor(() => expect(result.current.loading).toBe(false));

      expect(result.current.data).not.toBeNull();
    },
    30000
  );
});
