import { eq } from 'drizzle-orm';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import * as Crypto from 'expo-crypto';
import { goalAllocations, goals } from '../../db/schema';

export type GoalPriority = 'low' | 'medium' | 'high';

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  targetDate: Date | null;
  priority: GoalPriority;
  createdAt: Date;
}

export interface CreateGoalInput {
  name: string;
  targetAmount: number;
  targetDate: Date | null;
  priority: GoalPriority;
}

export function createGoalRepository(db: BaseSQLiteDatabase<any, any>) {
  return {
    async create(input: CreateGoalInput): Promise<Goal> {
      const goal: Goal = {
        id: Crypto.randomUUID(),
        ...input,
        createdAt: new Date(),
      };
      db.insert(goals).values(goal).run();
      return goal;
    },

    async findAll(): Promise<Goal[]> {
      return db.select().from(goals).all() as Goal[];
    },

    async findById(id: string): Promise<Goal | undefined> {
      const rows = db.select().from(goals).where(eq(goals.id, id)).all();
      return rows[0] as Goal | undefined;
    },

    async update(id: string, input: Partial<CreateGoalInput>): Promise<void> {
      db.update(goals).set(input).where(eq(goals.id, id)).run();
    },

    /**
     * Allocations only mean something attached to their goal, so removal
     * cascades — unlike Category/Wallet, which block deletion instead.
     */
    async remove(id: string): Promise<void> {
      db.delete(goalAllocations).where(eq(goalAllocations.goalId, id)).run();
      db.delete(goals).where(eq(goals.id, id)).run();
    },
  };
}

export type GoalRepository = ReturnType<typeof createGoalRepository>;
