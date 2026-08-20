import { eq } from 'drizzle-orm';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import * as Crypto from 'expo-crypto';
import { billPayments } from '../../db/schema';

export interface BillPayment {
  id: string;
  billId: string;
  paidAt: Date;
  createdAt: Date;
}

export interface CreateBillPaymentInput {
  billId: string;
  paidAt: Date;
}

export function createBillPaymentRepository(db: BaseSQLiteDatabase<any, any>) {
  return {
    async create(input: CreateBillPaymentInput): Promise<BillPayment> {
      const payment: BillPayment = {
        id: Crypto.randomUUID(),
        ...input,
        createdAt: new Date(),
      };
      db.insert(billPayments).values(payment).run();
      return payment;
    },

    async findAll(): Promise<BillPayment[]> {
      return db.select().from(billPayments).all() as BillPayment[];
    },

    async findByBillId(billId: string): Promise<BillPayment[]> {
      return db
        .select()
        .from(billPayments)
        .where(eq(billPayments.billId, billId))
        .all() as BillPayment[];
    },
  };
}

export type BillPaymentRepository = ReturnType<typeof createBillPaymentRepository>;
