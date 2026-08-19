import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { runMigrations } from './migrations';
import { wallets } from './schema';

describe('database schema', () => {
  it('creates tables and allows insert/query round-trip', () => {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    runMigrations(db);

    db.insert(wallets)
      .values({
        id: 'w1',
        name: 'Cash',
        type: 'cash',
        initialBalance: 100000,
        createdAt: new Date(),
      })
      .run();

    const rows = db.select().from(wallets).all();

    expect(rows).toHaveLength(1);
    expect(rows[0].name).toBe('Cash');
  });
});
