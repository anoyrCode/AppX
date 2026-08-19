import { eq } from 'drizzle-orm';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import * as Crypto from 'expo-crypto';
import { categories } from '../../db/schema';
import { DEFAULT_CATEGORIES } from './defaultCategories';

export type CategoryType = 'expense' | 'income';

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  type: CategoryType;
  createdAt: Date;
}

export interface CreateCategoryInput {
  name: string;
  icon: string;
  color: string;
  type: CategoryType;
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

    async findById(id: string): Promise<Category | undefined> {
      const rows = db.select().from(categories).where(eq(categories.id, id)).all();
      return rows[0] as Category | undefined;
    },

    async findByType(type: CategoryType): Promise<Category[]> {
      return db.select().from(categories).where(eq(categories.type, type)).all() as Category[];
    },

    async update(id: string, input: Partial<CreateCategoryInput>): Promise<void> {
      db.update(categories).set(input).where(eq(categories.id, id)).run();
    },

    async remove(id: string): Promise<void> {
      db.delete(categories).where(eq(categories.id, id)).run();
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
