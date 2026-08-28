import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import { renderHook, act, waitFor } from '@testing-library/react-native';
import { runMigrations } from '../../db/migrations';
import { categories } from '../../db/schema';
import { createTransactionRepository } from '../transaction/transactionRepository';
import { useWallets } from './useWallets';

let mockUuidCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `wallet-uuid-${++mockUuidCounter}`),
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

describe('useWallets', () => {
  beforeEach(() => {
    mockUuidCounter = 0;
    const sqlite = new Database(':memory:');
    mockDb = drizzle(sqlite);
    runMigrations(mockDb);

    // Transactions carry a foreign key to categories, enforced by the test driver.
    mockDb
      .insert(categories)
      .values({ id: 'c1', name: 'Kopi', icon: 'cafe', color: '#DC2626', type: 'expense', createdAt: new Date() })
      .run();
  });

  it('loads wallets on mount', async () => {
    const { result } = await renderHook(() => useWallets());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.wallets).toEqual([]);
  });

  it('creates a wallet and refreshes the list', async () => {
    const { result } = await renderHook(() => useWallets());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createWallet({ name: 'Cash', type: 'cash', initialBalance: 100000 });
    });

    expect(result.current.wallets).toHaveLength(1);
    expect(result.current.wallets[0].name).toBe('Cash');
  });

  it('computes total balance across wallets', async () => {
    const { result } = await renderHook(() => useWallets());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createWallet({ name: 'Cash', type: 'cash', initialBalance: 100000 });
      await result.current.createWallet({ name: 'BCA', type: 'bank', initialBalance: 500000 });
    });

    expect(result.current.totalBalance).toBe(600000);
  });

  it('updates a wallet', async () => {
    const { result } = await renderHook(() => useWallets());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createWallet({ name: 'Cash', type: 'cash', initialBalance: 0 });
    });
    const walletId = result.current.wallets[0].id;

    await act(async () => {
      await result.current.updateWallet(walletId, { name: 'Dompet Tunai' });
    });

    expect(result.current.wallets[0].name).toBe('Dompet Tunai');
  });

  it('removes a wallet', async () => {
    const { result } = await renderHook(() => useWallets());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createWallet({ name: 'Cash', type: 'cash', initialBalance: 0 });
    });
    const walletId = result.current.wallets[0].id;

    await act(async () => {
      await result.current.removeWallet(walletId);
    });

    expect(result.current.wallets).toHaveLength(0);
  });

  it('refuses to delete a wallet that still has transactions', async () => {
    const { result } = await renderHook(() => useWallets());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createWallet({ name: 'Cash', type: 'cash', initialBalance: 100000 });
    });
    const walletId = result.current.wallets[0].id;

    await createTransactionRepository(mockDb).create({
      walletId,
      categoryId: 'c1',
      type: 'expense',
      amount: 25000,
      occurredAt: new Date(),
    });

    // Deleting would orphan the transaction: it would keep showing in history
    // and in the monthly summary while no longer affecting any balance.
    await expect(result.current.removeWallet(walletId)).rejects.toThrow(
      'Wallet ini masih punya transaksi'
    );

    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.wallets).toHaveLength(1);
  });

  it('adds transaction net to the wallet starting balance', async () => {
    const { result } = await renderHook(() => useWallets());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createWallet({ name: 'Cash', type: 'cash', initialBalance: 100000 });
    });
    const walletId = result.current.wallets[0].id;

    await createTransactionRepository(mockDb).create({
      walletId,
      categoryId: 'c1',
      type: 'expense',
      amount: 25000,
      occurredAt: new Date(),
    });

    await act(async () => {
      await result.current.refresh();
    });

    expect(result.current.wallets[0].balance).toBe(75000);
    expect(result.current.totalBalance).toBe(75000);
  });

  it('keeps the starting balance when a wallet has no transactions', async () => {
    const { result } = await renderHook(() => useWallets());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createWallet({ name: 'Cash', type: 'cash', initialBalance: 100000 });
    });

    expect(result.current.wallets[0].balance).toBe(100000);
  });

  it('stops loading even when the read fails, rather than spinning forever', async () => {
    // setLoading(false) sits after the await, so a rejected read skipped it and
    // left the screen on its spinner for good, with the error lost too. Ending
    // in the empty state at least says something, and matches what every screen
    // already knows how to render.
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    mockDb = {
      select: () => {
        throw new Error('database unavailable');
      },
    } as unknown as BaseSQLiteDatabase<any, any>;

    const { result } = await renderHook(() => useWallets());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.wallets).toEqual([]);
  });
});
