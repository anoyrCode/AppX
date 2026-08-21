import { eq } from 'drizzle-orm';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import * as Crypto from 'expo-crypto';
import { taskCompletions, tasks } from '../../db/schema';

export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskRecurrence = 'once' | 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface Task {
  id: string;
  title: string;
  dueDate: Date;
  priority: TaskPriority;
  recurrence: TaskRecurrence;
  recurrenceEndDate: Date | null;
  maxOccurrences: number | null;
  notificationId: string | null;
  createdAt: Date;
}

export interface CreateTaskInput {
  title: string;
  dueDate: Date;
  priority: TaskPriority;
  recurrence: TaskRecurrence;
  recurrenceEndDate: Date | null;
  maxOccurrences: number | null;
}

export function createTaskRepository(db: BaseSQLiteDatabase<any, any>) {
  return {
    async create(input: CreateTaskInput): Promise<Task> {
      const task: Task = {
        id: Crypto.randomUUID(),
        ...input,
        notificationId: null,
        createdAt: new Date(),
      };
      db.insert(tasks).values(task).run();
      return task;
    },

    async findAll(): Promise<Task[]> {
      return db.select().from(tasks).all() as Task[];
    },

    async findById(id: string): Promise<Task | undefined> {
      const rows = db.select().from(tasks).where(eq(tasks.id, id)).all();
      return rows[0] as Task | undefined;
    },

    async update(
      id: string,
      input: Partial<CreateTaskInput> & { notificationId?: string | null }
    ): Promise<void> {
      db.update(tasks).set(input).where(eq(tasks.id, id)).run();
    },

    /**
     * Completions only mean something attached to their task, so removal cascades —
     * unlike Category/Wallet, which block deletion instead.
     */
    async remove(id: string): Promise<void> {
      db.delete(taskCompletions).where(eq(taskCompletions.taskId, id)).run();
      db.delete(tasks).where(eq(tasks.id, id)).run();
    },
  };
}

export type TaskRepository = ReturnType<typeof createTaskRepository>;
