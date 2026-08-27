import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { sql } from 'drizzle-orm';
import { runMigrations } from './migrations';
import { wallets } from './schema';

function columnNames(db: ReturnType<typeof drizzle>, table: string): string[] {
  return (db.all(sql.raw(`PRAGMA table_info(${table})`)) as { name: string }[]).map(
    (column) => column.name
  );
}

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

  it('is safe to run repeatedly on an already-migrated database', () => {
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);

    runMigrations(db);
    expect(() => runMigrations(db)).not.toThrow();
  });

  it('adds onboarding_completed to an app_settings table created before that column existed', () => {
    // Migrations are a plain list of CREATE TABLE IF NOT EXISTS statements
    // with no version tracking, so an existing install already has the old
    // app_settings table and the CREATE is skipped for it. New columns have
    // to arrive via ALTER TABLE, which must not re-run on later launches.
    const sqlite = new Database(':memory:');
    const db = drizzle(sqlite);
    db.run(
      sql.raw(
        `CREATE TABLE app_settings (
          id TEXT PRIMARY KEY,
          theme TEXT NOT NULL,
          reminders_enabled INTEGER NOT NULL
        )`
      )
    );
    db.run(sql.raw(`INSERT INTO app_settings VALUES ('singleton', 'dark', 1)`));

    runMigrations(db);

    expect(columnNames(db, 'app_settings')).toContain('onboarding_completed');
    // The pre-existing row must survive and default to "not yet onboarded".
    const rows = db.all(sql.raw(`SELECT * FROM app_settings`)) as Record<string, unknown>[];
    expect(rows).toHaveLength(1);
    expect(rows[0].theme).toBe('dark');
    expect(rows[0].onboarding_completed).toBe(0);
  });
});
