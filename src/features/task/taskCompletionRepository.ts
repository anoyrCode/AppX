import { eq } from 'drizzle-orm';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import * as Crypto from 'expo-crypto';
import { taskCompletions } from '../../db/schema';

export interface TaskCompletion {
  id: string;
  taskId: string;
  completedAt: Date;
  createdAt: Date;
}

export interface CreateTaskCompletionInput {
  taskId: string;
  completedAt: Date;
}

export function createTaskCompletionRepository(db: BaseSQLiteDatabase<any, any>) {
  return {
    async create(input: CreateTaskCompletionInput): Promise<TaskCompletion> {
      const completion: TaskCompletion = {
        id: Crypto.randomUUID(),
        ...input,
        createdAt: new Date(),
      };
      db.insert(taskCompletions).values(completion).run();
      return completion;
    },

    async findAll(): Promise<TaskCompletion[]> {
      return db.select().from(taskCompletions).all() as TaskCompletion[];
    },

    async findByTaskId(taskId: string): Promise<TaskCompletion[]> {
      return db
        .select()
        .from(taskCompletions)
        .where(eq(taskCompletions.taskId, taskId))
        .all() as TaskCompletion[];
    },
  };
}

export type TaskCompletionRepository = ReturnType<typeof createTaskCompletionRepository>;
