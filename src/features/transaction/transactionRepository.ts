import { desc, eq } from 'drizzle-orm';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import * as Crypto from 'expo-crypto';
import { transactions } from '../../db/schema';

export type TransactionType = 'expense' | 'income';

export interface Transaction {
  id: string;
  walletId: string;
  categoryId: string;
  type: TransactionType;
  amount: number;
  note: string | null;
  occurredAt: Date;
  createdAt: Date;
}

export interface CreateTransactionInput {
  walletId: string;
  categoryId: string;
  type: TransactionType;
  amount: number;
  note?: string | null;
  occurredAt: Date;
}

export function createTransactionRepository(db: BaseSQLiteDatabase<any, any>) {
  return {
    async create(input: CreateTransactionInput): Promise<Transaction> {
      const transaction: Transaction = {
        id: Crypto.randomUUID(),
        walletId: input.walletId,
        categoryId: input.categoryId,
        type: input.type,
        amount: input.amount,
        note: input.note ?? null,
        occurredAt: input.occurredAt,
        createdAt: new Date(),
      };
      db.insert(transactions).values(transaction).run();
      return transaction;
    },

    async findAll(): Promise<Transaction[]> {
      return db
        .select()
        .from(transactions)
        .orderBy(desc(transactions.occurredAt))
        .all() as Transaction[];
    },

    async findById(id: string): Promise<Transaction | undefined> {
      const rows = db.select().from(transactions).where(eq(transactions.id, id)).all();
      return rows[0] as Transaction | undefined;
    },

    async update(id: string, input: Partial<CreateTransactionInput>): Promise<void> {
      db.update(transactions).set(input).where(eq(transactions.id, id)).run();
    },

    async remove(id: string): Promise<void> {
      db.delete(transactions).where(eq(transactions.id, id)).run();
    },

    async countByWallet(walletId: string): Promise<number> {
      return db.select().from(transactions).where(eq(transactions.walletId, walletId)).all().length;
    },

    async countByCategory(categoryId: string): Promise<number> {
      return db.select().from(transactions).where(eq(transactions.categoryId, categoryId)).all()
        .length;
    },

    /**
     * Income minus expense per wallet id. Wallets with no transactions are
     * simply absent from the map — callers treat a missing key as zero.
     */
    async netByWallet(): Promise<Record<string, number>> {
      const rows = db.select().from(transactions).all() as Transaction[];
      return rows.reduce<Record<string, number>>((net, row) => {
        const delta = row.type === 'income' ? row.amount : -row.amount;
        net[row.walletId] = (net[row.walletId] ?? 0) + delta;
        return net;
      }, {});
    },
  };
}

export type TransactionRepository = ReturnType<typeof createTransactionRepository>;
