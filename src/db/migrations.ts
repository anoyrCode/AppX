import { sql } from 'drizzle-orm';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';

export const MIGRATIONS: string[] = [
  `CREATE TABLE IF NOT EXISTS wallets (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    initial_balance REAL NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    icon TEXT NOT NULL,
    color TEXT NOT NULL,
    type TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    wallet_id TEXT NOT NULL REFERENCES wallets(id),
    category_id TEXT NOT NULL REFERENCES categories(id),
    type TEXT NOT NULL,
    amount REAL NOT NULL,
    note TEXT,
    occurred_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS budgets (
    id TEXT PRIMARY KEY,
    category_id TEXT NOT NULL REFERENCES categories(id),
    month TEXT NOT NULL,
    amount REAL NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS goals (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    target_amount REAL NOT NULL,
    target_date INTEGER,
    priority TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS goal_allocations (
    id TEXT PRIMARY KEY,
    goal_id TEXT NOT NULL REFERENCES goals(id),
    amount REAL NOT NULL,
    occurred_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS bills (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    amount REAL NOT NULL,
    due_date INTEGER NOT NULL,
    recurrence TEXT NOT NULL,
    recurrence_end_date INTEGER,
    max_payments INTEGER,
    notification_id TEXT,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS bill_payments (
    id TEXT PRIMARY KEY,
    bill_id TEXT NOT NULL REFERENCES bills(id),
    paid_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    due_date INTEGER NOT NULL,
    priority TEXT NOT NULL,
    recurrence TEXT NOT NULL,
    recurrence_end_date INTEGER,
    max_occurrences INTEGER,
    notification_id TEXT,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS task_completions (
    id TEXT PRIMARY KEY,
    task_id TEXT NOT NULL REFERENCES tasks(id),
    completed_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS app_settings (
    id TEXT PRIMARY KEY,
    theme TEXT NOT NULL,
    reminders_enabled INTEGER NOT NULL,
    onboarding_completed INTEGER NOT NULL DEFAULT 0,
    auto_backup_uri TEXT,
    last_backup_at INTEGER,
    app_lock_enabled INTEGER NOT NULL DEFAULT 0,
    app_lock_timeout_seconds INTEGER NOT NULL DEFAULT 60,
    screen_privacy_enabled INTEGER NOT NULL DEFAULT 0
  )`,
];

/**
 * Columns added to tables that already shipped. The CREATE TABLE statements
 * above carry them too (for fresh installs), but an existing database already
 * has the table, so `IF NOT EXISTS` skips it and the column would never
 * arrive. SQLite has no `ADD COLUMN IF NOT EXISTS`, and re-running a plain
 * ALTER throws once the column is there — so each one is applied only after
 * checking the live table.
 *
 * Every addition must be NOT NULL DEFAULT ... or nullable: existing rows are
 * backfilled with the default.
 */
const COLUMN_ADDITIONS = [
  { table: 'app_settings', column: 'onboarding_completed', definition: 'INTEGER NOT NULL DEFAULT 0' },
  // Nullable rather than defaulted: NULL is the meaningful value here — no
  // folder granted, so auto-backup is off, which is right for an install that
  // predates the feature.
  { table: 'app_settings', column: 'auto_backup_uri', definition: 'TEXT' },
  { table: 'app_settings', column: 'last_backup_at', definition: 'INTEGER' },
  // Device-local, like the two above: the PIN itself is in SecureStore, and these
  // describe how this phone's lock behaves.
  { table: 'app_settings', column: 'app_lock_enabled', definition: 'INTEGER NOT NULL DEFAULT 0' },
  { table: 'app_settings', column: 'app_lock_timeout_seconds', definition: 'INTEGER NOT NULL DEFAULT 60' },
  { table: 'app_settings', column: 'screen_privacy_enabled', definition: 'INTEGER NOT NULL DEFAULT 0' },
];

export function runMigrations(db: BaseSQLiteDatabase<any, any>) {
  for (const statement of MIGRATIONS) {
    db.run(sql.raw(statement));
  }

  for (const { table, column, definition } of COLUMN_ADDITIONS) {
    const columns = db.all(sql.raw(`PRAGMA table_info(${table})`)) as { name: string }[];
    if (!columns.some((existing) => existing.name === column)) {
      db.run(sql.raw(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`));
    }
  }
}
