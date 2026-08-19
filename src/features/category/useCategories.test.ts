import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import { renderHook, act, waitFor } from '@testing-library/react-native';
import { runMigrations } from '../../db/migrations';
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
