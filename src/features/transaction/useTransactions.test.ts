import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import { renderHook, act, waitFor } from '@testing-library/react-native';
import { runMigrations } from '../../db/migrations';
import { categories, wallets } from '../../db/schema';
import { createTransactionRepository } from './transactionRepository';
import { useTransactions } from './useTransactions';

let mockUuidCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `txn-uuid-${++mockUuidCounter}`),
}));

let mockDb: BaseSQLiteDatabase<any, any>;
jest.mock('@/db/DbProvider', () => ({
  useDb: () => mockDb,
}));

// Captures the focus callback so a test can simulate the screen being
// returned to, which is what happens when a tab regains focus.
let mockFocusCallback: (() => void) | null = null;
jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void) => {
    mockFocusCallback = callback;
    require('react').useEffect(callback, [callback]);
  },
}));

const baseInput = {
  walletId: 'w1',
  categoryId: 'c1',
  type: 'expense' as const,
  amount: 25000,
  note: 'Kopi',
  occurredAt: new Date('2026-08-19T03:00:00.000Z'),
};

describe('useTransactions', () => {
  beforeEach(() => {
    mockUuidCounter = 0;
    const sqlite = new Database(':memory:');
    mockDb = drizzle(sqlite);
    runMigrations(mockDb);

    // Foreign keys are enforced by the test driver — seed the referenced rows.
    mockDb
      .insert(wallets)
      .values({ id: 'w1', name: 'Cash', type: 'cash', initialBalance: 0, createdAt: new Date() })
      .run();
    mockDb
      .insert(categories)
      .values({ id: 'c1', name: 'Kopi', icon: 'cafe', color: '#DC2626', type: 'expense', createdAt: new Date() })
      .run();
  });

  it('loads transactions on mount', async () => {
    const { result } = await renderHook(() => useTransactions());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.transactions).toEqual([]);
  });

  it('creates a transaction and refreshes the list', async () => {
    const { result } = await renderHook(() => useTransactions());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createTransaction(baseInput);
    });

    expect(result.current.transactions).toHaveLength(1);
    expect(result.current.transactions[0].note).toBe('Kopi');
  });

  it('updates a transaction', async () => {
    const { result } = await renderHook(() => useTransactions());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createTransaction(baseInput);
    });
    const transactionId = result.current.transactions[0].id;

    await act(async () => {
      await result.current.updateTransaction(transactionId, { amount: 30000 });
    });

    expect(result.current.transactions[0].amount).toBe(30000);
  });

  it('reloads when the screen regains focus', async () => {
    const { result } = await renderHook(() => useTransactions());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.transactions).toHaveLength(0);

    // A transaction recorded on another screen while this one sat in the
    // background — tab screens stay mounted, so without a focus refresh this
    // list would keep showing stale data.
    await createTransactionRepository(mockDb).create(baseInput);

    await act(async () => {
      mockFocusCallback?.();
    });

    expect(result.current.transactions).toHaveLength(1);
  });

  it('removes a transaction', async () => {
    const { result } = await renderHook(() => useTransactions());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createTransaction(baseInput);
    });
    const transactionId = result.current.transactions[0].id;

    await act(async () => {
      await result.current.removeTransaction(transactionId);
    });

    expect(result.current.transactions).toHaveLength(0);
  });
});
