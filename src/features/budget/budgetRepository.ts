import { and, eq } from 'drizzle-orm';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import * as Crypto from 'expo-crypto';
import { budgets } from '../../db/schema';

export interface Budget {
  id: string;
  categoryId: string;
  /** Calendar month this limit applies to, as `YYYY-MM`. */
  month: string;
  amount: number;
  createdAt: Date;
}

export interface CreateBudgetInput {
  categoryId: string;
  month: string;
  amount: number;
}

export function createBudgetRepository(db: BaseSQLiteDatabase<any, any>) {
  return {
    async create(input: CreateBudgetInput): Promise<Budget> {
      const budget: Budget = {
        id: Crypto.randomUUID(),
        ...input,
        createdAt: new Date(),
      };
      db.insert(budgets).values(budget).run();
      return budget;
    },

    async findAll(): Promise<Budget[]> {
      return db.select().from(budgets).all() as Budget[];
    },

    async findByMonth(month: string): Promise<Budget[]> {
      return db.select().from(budgets).where(eq(budgets.month, month)).all() as Budget[];
    },

    async findById(id: string): Promise<Budget | undefined> {
      const rows = db.select().from(budgets).where(eq(budgets.id, id)).all();
      return rows[0] as Budget | undefined;
    },

    async update(id: string, input: Partial<CreateBudgetInput>): Promise<void> {
      db.update(budgets).set(input).where(eq(budgets.id, id)).run();
    },

    async remove(id: string): Promise<void> {
      db.delete(budgets).where(eq(budgets.id, id)).run();
    },

    async countByCategory(categoryId: string): Promise<number> {
      return db.select().from(budgets).where(eq(budgets.categoryId, categoryId)).all().length;
    },

    /** Guards the one-budget-per-category-per-month rule. */
    async existsForCategory(categoryId: string, month: string): Promise<boolean> {
      const rows = db
        .select()
        .from(budgets)
        .where(and(eq(budgets.categoryId, categoryId), eq(budgets.month, month)))
        .all();
      return rows.length > 0;
    },
  };
}

export type BudgetRepository = ReturnType<typeof createBudgetRepository>;
