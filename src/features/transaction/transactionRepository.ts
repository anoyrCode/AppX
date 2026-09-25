import { and, desc, eq, gte, lt, sql } from 'drizzle-orm';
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

/**
 * Entries are filed at their day's midnight, so `occurredAt` ties for every
 * transaction in a day, and SQLite returns a tie oldest-entered first. The
 * entry time breaks it, so what was just recorded comes first — the Home
 * screen's "Transaksi Terakhir" shows only the top few.
 */
const NEWEST_FIRST = [desc(transactions.occurredAt), desc(transactions.createdAt)];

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
        .orderBy(...NEWEST_FIRST)
        .all() as Transaction[];
    },

    /**
     * Transactions inside one calendar month (`2026-08`), newest first.
     *
     * The bounds are local midnights, matching `monthKey()`, which groups by the
     * device's own calendar. Callers that only need one month (budgets) use this
     * instead of `findAll()` so the work stays bounded by that month, not by the
     * whole history.
     */
    async findByMonth(month: string): Promise<Transaction[]> {
      const [year, monthNumber] = month.split('-').map(Number);
      const start = new Date(year, monthNumber - 1, 1);
      const end = new Date(year, monthNumber, 1);
      return db
        .select()
        .from(transactions)
        .where(and(gte(transactions.occurredAt, start), lt(transactions.occurredAt, end)))
        .orderBy(...NEWEST_FIRST)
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
      // Summed in SQL rather than by loading every transaction: this runs on the
      // JS thread each time a screen showing balances gains focus, and pulling
      // (and Date-mapping) the whole table just to add it up grows with history.
      const rows = db
        .select({
          walletId: transactions.walletId,
          net: sql<number>`sum(case when ${transactions.type} = 'income' then ${transactions.amount} else -${transactions.amount} end)`.mapWith(
            Number
          ),
        })
        .from(transactions)
        .groupBy(transactions.walletId)
        .all() as { walletId: string; net: number }[];

      const net: Record<string, number> = {};
      for (const row of rows) {
        net[row.walletId] = row.net;
      }
      return net;
    },
  };
}

export type TransactionRepository = ReturnType<typeof createTransactionRepository>;
