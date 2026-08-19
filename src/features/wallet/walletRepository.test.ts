import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { runMigrations } from '../../db/migrations';
import { createWalletRepository } from './walletRepository';

jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => 'test-uuid-1'),
}));

describe('walletRepository', () => {
  function setup() {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    runMigrations(db);
    return createWalletRepository(db);
  }

  it('creates a wallet and returns it with a generated id', async () => {
    const repo = setup();

    const wallet = await repo.create({ name: 'BCA', type: 'bank', initialBalance: 500000 });

    expect(wallet.id).toBe('test-uuid-1');
    expect(wallet.name).toBe('BCA');
  });

  it('lists all created wallets', async () => {
    const repo = setup();
    await repo.create({ name: 'Cash', type: 'cash', initialBalance: 100000 });

    const all = await repo.findAll();

    expect(all).toHaveLength(1);
    expect(all[0].name).toBe('Cash');
  });

  it('updates a wallet name', async () => {
    const repo = setup();
    const wallet = await repo.create({ name: 'Cash', type: 'cash', initialBalance: 0 });

    await repo.update(wallet.id, { name: 'Dompet Tunai' });

    const updated = await repo.findById(wallet.id);
    expect(updated?.name).toBe('Dompet Tunai');
  });

  it('deletes a wallet', async () => {
    const repo = setup();
    const wallet = await repo.create({ name: 'Cash', type: 'cash', initialBalance: 0 });

    await repo.remove(wallet.id);

    const found = await repo.findById(wallet.id);
    expect(found).toBeUndefined();
  });
});
