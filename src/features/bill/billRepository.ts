import { eq } from 'drizzle-orm';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import * as Crypto from 'expo-crypto';
import { billPayments, bills } from '../../db/schema';

export type BillRecurrence = 'once' | 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface Bill {
  id: string;
  name: string;
  amount: number;
  dueDate: Date;
  recurrence: BillRecurrence;
  recurrenceEndDate: Date | null;
  maxPayments: number | null;
  notificationId: string | null;
  createdAt: Date;
}

export interface CreateBillInput {
  name: string;
  amount: number;
  dueDate: Date;
  recurrence: BillRecurrence;
  recurrenceEndDate: Date | null;
  maxPayments: number | null;
}

export function createBillRepository(db: BaseSQLiteDatabase<any, any>) {
  return {
    async create(input: CreateBillInput): Promise<Bill> {
      const bill: Bill = {
        id: Crypto.randomUUID(),
        ...input,
        notificationId: null,
        createdAt: new Date(),
      };
      db.insert(bills).values(bill).run();
      return bill;
    },

    async findAll(): Promise<Bill[]> {
      return db.select().from(bills).all() as Bill[];
    },

    async findById(id: string): Promise<Bill | undefined> {
      const rows = db.select().from(bills).where(eq(bills.id, id)).all();
      return rows[0] as Bill | undefined;
    },

    async update(
      id: string,
      input: Partial<CreateBillInput> & { notificationId?: string | null }
    ): Promise<void> {
      db.update(bills).set(input).where(eq(bills.id, id)).run();
    },

    /**
     * Payments only mean something attached to their bill, so removal cascades —
     * unlike Category/Wallet, which block deletion instead.
     */
    async remove(id: string): Promise<void> {
      db.delete(billPayments).where(eq(billPayments.billId, id)).run();
      db.delete(bills).where(eq(bills.id, id)).run();
    },
  };
}

export type BillRepository = ReturnType<typeof createBillRepository>;
