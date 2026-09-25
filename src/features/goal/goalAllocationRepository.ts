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

    /**
     * Records an allocation, refusing a withdrawal larger than what the goal
     * currently holds.
     *
     * The balance is read and the row written with no `await` in between, so
     * two withdrawals started together cannot both pass the check against the
     * same balance — a check made against a screen's cached state could.
     */
    async createUnlessOverdrawn(input: CreateGoalAllocationInput): Promise<GoalAllocation> {
      if (input.amount < 0) {
        const rows = db
          .select({ amount: goalAllocations.amount })
          .from(goalAllocations)
          .where(eq(goalAllocations.goalId, input.goalId))
          .all() as { amount: number }[];
        const saved = rows.reduce((total, row) => total + row.amount, 0);
        if (Math.abs(input.amount) > saved) {
          throw new Error('Jumlah tarik melebihi saldo tersimpan goal ini');
        }
      }
      return this.create(input);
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
