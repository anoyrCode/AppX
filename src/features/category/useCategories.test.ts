import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import { renderHook, act, waitFor } from '@testing-library/react-native';
import { runMigrations } from '../../db/migrations';
import { wallets } from '../../db/schema';
import { createBudgetRepository } from '../budget/budgetRepository';
import { createTransactionRepository } from '../transaction/transactionRepository';
import { createCategoryRepository } from './categoryRepository';
import { useCategories } from './useCategories';

let mockUuidCounter = 0;
jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `category-uuid-${++mockUuidCounter}`),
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

describe('useCategories', () => {
  beforeEach(() => {
    mockUuidCounter = 0;
    const sqlite = new Database(':memory:');
    mockDb = drizzle(sqlite);
    runMigrations(mockDb);
  });

  it('loads categories on mount', async () => {
    const { result } = await renderHook(() => useCategories());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.categories).toEqual([]);
  });

  it('creates a category and refreshes the list', async () => {
    const { result } = await renderHook(() => useCategories());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createCategory({
        name: 'Kopi',
        icon: 'cafe',
        color: '#DC2626',
        type: 'expense',
      });
    });

    expect(result.current.categories).toHaveLength(1);
    expect(result.current.categories[0].name).toBe('Kopi');
  });

  it('splits categories by type', async () => {
    const { result } = await renderHook(() => useCategories());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createCategory({ name: 'Kopi', icon: 'cafe', color: '#DC2626', type: 'expense' });
      await result.current.createCategory({ name: 'Gaji', icon: 'wallet', color: '#1F9D55', type: 'income' });
    });

    expect(result.current.byType('expense')).toHaveLength(1);
    expect(result.current.byType('income')).toHaveLength(1);
  });

  it('updates a category', async () => {
    const { result } = await renderHook(() => useCategories());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createCategory({ name: 'Kopi', icon: 'cafe', color: '#DC2626', type: 'expense' });
    });
    const categoryId = result.current.categories[0].id;

    await act(async () => {
      await result.current.updateCategory(categoryId, { name: 'Kopi Susu' });
    });

    expect(result.current.categories[0].name).toBe('Kopi Susu');
  });

  describe('changing the type of a category', () => {
    async function createUsedCategory() {
      const { result } = await renderHook(() => useCategories());
      await waitFor(() => expect(result.current.loading).toBe(false));
      await act(async () => {
        await result.current.createCategory({ name: 'Kopi', icon: 'cafe', color: '#DC2626', type: 'expense' });
      });
      const categoryId = result.current.categories[0].id;
      mockDb
        .insert(wallets)
        .values({ id: 'w1', name: 'Cash', type: 'cash', initialBalance: 0, createdAt: new Date() })
        .run();
      await createTransactionRepository(mockDb).create({
        walletId: 'w1',
        categoryId,
        type: 'expense',
        amount: 25000,
        occurredAt: new Date(),
      });
      return { result, categoryId };
    }

    it('refuses while transactions still use it', async () => {
      // Its expense entries would then sit under an income category: the edit
      // form could no longer offer it for them, and budgets on it would track
      // spending against an income category.
      const { result, categoryId } = await createUsedCategory();

      await expect(
        result.current.updateCategory(categoryId, { name: 'Kopi', type: 'income' })
      ).rejects.toThrow('Tipe kategori ini tidak bisa diubah');

      const stored = await createCategoryRepository(mockDb).findById(categoryId);
      expect(stored?.type).toBe('expense');
    });

    it('refuses while a budget still uses it', async () => {
      const { result } = await renderHook(() => useCategories());
      await waitFor(() => expect(result.current.loading).toBe(false));
      await act(async () => {
        await result.current.createCategory({ name: 'Kopi', icon: 'cafe', color: '#DC2626', type: 'expense' });
      });
      const categoryId = result.current.categories[0].id;
      await createBudgetRepository(mockDb).create({ categoryId, month: '2026-08', amount: 100000 });

      await expect(result.current.updateCategory(categoryId, { type: 'income' })).rejects.toThrow(
        'Tipe kategori ini tidak bisa diubah'
      );
    });

    it('still saves other changes to a category in use, which the form sends with its type', async () => {
      const { result, categoryId } = await createUsedCategory();

      await act(async () => {
        await result.current.updateCategory(categoryId, { name: 'Kopi Susu', type: 'expense' });
      });

      expect(result.current.categories[0].name).toBe('Kopi Susu');
    });

    it('allows it for a category nothing uses yet', async () => {
      const { result } = await renderHook(() => useCategories());
      await waitFor(() => expect(result.current.loading).toBe(false));
      await act(async () => {
        await result.current.createCategory({ name: 'Kopi', icon: 'cafe', color: '#DC2626', type: 'expense' });
      });
      const categoryId = result.current.categories[0].id;

      await act(async () => {
        await result.current.updateCategory(categoryId, { type: 'income' });
      });

      expect(result.current.categories[0].type).toBe('income');
    });
  });

  it('refuses to delete a category that is still used by a transaction', async () => {
    const { result } = await renderHook(() => useCategories());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createCategory({
        name: 'Kopi',
        icon: 'cafe',
        color: '#DC2626',
        type: 'expense',
      });
    });
    const categoryId = result.current.categories[0].id;

    mockDb
      .insert(wallets)
      .values({ id: 'w1', name: 'Cash', type: 'cash', initialBalance: 0, createdAt: new Date() })
      .run();
    await createTransactionRepository(mockDb).create({
      walletId: 'w1',
      categoryId,
      type: 'expense',
      amount: 25000,
      occurredAt: new Date(),
    });

    await expect(result.current.removeCategory(categoryId)).rejects.toThrow(
      'Kategori ini masih dipakai'
    );
  });

  it('refuses to delete a category that still has a budget', async () => {
    const { result } = await renderHook(() => useCategories());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createCategory({
        name: 'Kopi',
        icon: 'cafe',
        color: '#DC2626',
        type: 'expense',
      });
    });
    const categoryId = result.current.categories[0].id;

    await createBudgetRepository(mockDb).create({
      categoryId,
      month: '2026-08',
      amount: 100000,
    });

    await expect(result.current.removeCategory(categoryId)).rejects.toThrow(
      'Kategori ini masih dipakai'
    );
  });

  it('removes a category', async () => {
    const { result } = await renderHook(() => useCategories());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createCategory({ name: 'Kopi', icon: 'cafe', color: '#DC2626', type: 'expense' });
    });
    const categoryId = result.current.categories[0].id;

    await act(async () => {
      await result.current.removeCategory(categoryId);
    });

    expect(result.current.categories).toHaveLength(0);
  });
});
