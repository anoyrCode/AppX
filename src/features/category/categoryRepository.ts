import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import * as Crypto from 'expo-crypto';
import { categories } from '../../db/schema';
import { DEFAULT_CATEGORIES } from './defaultCategories';

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  type: 'expense' | 'income';
  createdAt: Date;
}

export interface CreateCategoryInput {
  name: string;
  icon: string;
  color: string;
  type: 'expense' | 'income';
}

export function createCategoryRepository(db: BaseSQLiteDatabase<any, any>) {
  return {
    async create(input: CreateCategoryInput): Promise<Category> {
      const category: Category = {
        id: Crypto.randomUUID(),
        ...input,
        createdAt: new Date(),
      };
      db.insert(categories).values(category).run();
      return category;
    },

    async findAll(): Promise<Category[]> {
      return db.select().from(categories).all() as Category[];
    },

    async seedDefaults(): Promise<void> {
      const existing = await this.findAll();
      if (existing.length > 0) {
        return;
      }
      for (const input of DEFAULT_CATEGORIES) {
        await this.create(input);
      }
    },
  };
}

export type CategoryRepository = ReturnType<typeof createCategoryRepository>;
