import { eq } from 'drizzle-orm';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import * as Crypto from 'expo-crypto';
import { wallets } from '../../db/schema';

export type WalletType = 'cash' | 'bank' | 'ewallet' | 'credit_card';

export interface Wallet {
  id: string;
  name: string;
  type: WalletType;
  initialBalance: number;
  createdAt: Date;
}

export interface CreateWalletInput {
  name: string;
  type: WalletType;
  initialBalance: number;
}

export function createWalletRepository(db: BaseSQLiteDatabase<any, any>) {
  return {
    async create(input: CreateWalletInput): Promise<Wallet> {
      const wallet: Wallet = {
        id: Crypto.randomUUID(),
        name: input.name,
        type: input.type,
        initialBalance: input.initialBalance,
        createdAt: new Date(),
      };
      db.insert(wallets).values(wallet).run();
      return wallet;
    },

    async findAll(): Promise<Wallet[]> {
      return db.select().from(wallets).all() as Wallet[];
    },

    async findById(id: string): Promise<Wallet | undefined> {
      const rows = db.select().from(wallets).where(eq(wallets.id, id)).all();
      return rows[0] as Wallet | undefined;
    },

    async update(id: string, input: Partial<CreateWalletInput>): Promise<void> {
      db.update(wallets).set(input).where(eq(wallets.id, id)).run();
    },

    async remove(id: string): Promise<void> {
      db.delete(wallets).where(eq(wallets.id, id)).run();
    },
  };
}

export type WalletRepository = ReturnType<typeof createWalletRepository>;
