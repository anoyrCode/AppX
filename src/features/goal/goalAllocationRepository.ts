import { eq } from 'drizzle-orm';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import * as Crypto from 'expo-crypto';
import { goalAllocations } from '../../db/schema';

export interface GoalAllocation {
  id: string;
  goalId: string;
  /** Positif = setor, negatif = tarik. */
  amount: number;
  occurredAt: Date;
  createdAt: Date;
}

export interface CreateGoalAllocationInput {
  goalId: string;
  amount: number;
  occurredAt: Date;
}

export function createGoalAllocationRepository(db: BaseSQLiteDatabase<any, any>) {
  return {
    async create(input: CreateGoalAllocationInput): Promise<GoalAllocation> {
      const allocation: GoalAllocation = {
        id: Crypto.randomUUID(),
        ...input,
        createdAt: new Date(),
      };
      db.insert(goalAllocations).values(allocation).run();
      return allocation;
    },

    async findAll(): Promise<GoalAllocation[]> {
      return db.select().from(goalAllocations).all() as GoalAllocation[];
    },

    async findByGoalId(goalId: string): Promise<GoalAllocation[]> {
      return db
        .select()
        .from(goalAllocations)
        .where(eq(goalAllocations.goalId, goalId))
        .all() as GoalAllocation[];
    },
  };
}

export type GoalAllocationRepository = ReturnType<typeof createGoalAllocationRepository>;
