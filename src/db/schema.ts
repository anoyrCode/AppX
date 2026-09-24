import { sqliteTable, text, real, integer } from 'drizzle-orm/sqlite-core';

export const wallets = sqliteTable('wallets', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  type: text('type', { enum: ['cash', 'bank', 'ewallet', 'credit_card'] }).notNull(),
  initialBalance: real('initial_balance').notNull().default(0),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const categories = sqliteTable('categories', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  icon: text('icon').notNull(),
  color: text('color').notNull(),
  type: text('type', { enum: ['expense', 'income'] }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const budgets = sqliteTable('budgets', {
  id: text('id').primaryKey(),
  categoryId: text('category_id')
    .notNull()
    .references(() => categories.id),
  /** Calendar month this limit applies to, as `YYYY-MM`. */
  month: text('month').notNull(),
  amount: real('amount').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const transactions = sqliteTable('transactions', {
  id: text('id').primaryKey(),
  walletId: text('wallet_id').notNull().references(() => wallets.id),
  categoryId: text('category_id').notNull().references(() => categories.id),
  type: text('type', { enum: ['expense', 'income'] }).notNull(),
  amount: real('amount').notNull(),
  note: text('note'),
  occurredAt: integer('occurred_at', { mode: 'timestamp' }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const goals = sqliteTable('goals', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  targetAmount: real('target_amount').notNull(),
  /** Opsional — tidak semua goal punya deadline (mis. "Emergency Fund"). */
  targetDate: integer('target_date', { mode: 'timestamp' }),
  priority: text('priority', { enum: ['low', 'medium', 'high'] }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const goalAllocations = sqliteTable('goal_allocations', {
  id: text('id').primaryKey(),
  goalId: text('goal_id')
    .notNull()
    .references(() => goals.id),
  /** Positif = setor, negatif = tarik (FR-6: ditandai user, bukan dari wallet). */
  amount: real('amount').notNull(),
  occurredAt: integer('occurred_at', { mode: 'timestamp' }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const bills = sqliteTable('bills', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  amount: real('amount').notNull(),
  /** Tanggal jatuh tempo pertama/anchor — tidak berubah setelah dibuat. */
  dueDate: integer('due_date', { mode: 'timestamp' }).notNull(),
  recurrence: text('recurrence', {
    enum: ['once', 'daily', 'weekly', 'monthly', 'yearly'],
  }).notNull(),
  recurrenceEndDate: integer('recurrence_end_date', { mode: 'timestamp' }),
  maxPayments: integer('max_payments'),
  /** Id notifikasi lokal yang sedang aktif, dipakai buat cancel/reschedule. */
  notificationId: text('notification_id'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const billPayments = sqliteTable('bill_payments', {
  id: text('id').primaryKey(),
  billId: text('bill_id')
    .notNull()
    .references(() => bills.id),
  paidAt: integer('paid_at', { mode: 'timestamp' }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const tasks = sqliteTable('tasks', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  /** Tanggal jatuh tempo pertama/anchor — tidak berubah setelah dibuat. */
  dueDate: integer('due_date', { mode: 'timestamp' }).notNull(),
  priority: text('priority', { enum: ['low', 'medium', 'high'] }).notNull(),
  recurrence: text('recurrence', {
    enum: ['once', 'daily', 'weekly', 'monthly', 'yearly'],
  }).notNull(),
  recurrenceEndDate: integer('recurrence_end_date', { mode: 'timestamp' }),
  maxOccurrences: integer('max_occurrences'),
  /** Id notifikasi lokal yang sedang aktif, dipakai buat cancel/reschedule. */
  notificationId: text('notification_id'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const taskCompletions = sqliteTable('task_completions', {
  id: text('id').primaryKey(),
  taskId: text('task_id')
    .notNull()
    .references(() => tasks.id),
  completedAt: integer('completed_at', { mode: 'timestamp' }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const appSettings = sqliteTable('app_settings', {
  id: text('id').primaryKey(),
  theme: text('theme', { enum: ['light', 'dark', 'system'] }).notNull(),
  remindersEnabled: integer('reminders_enabled', { mode: 'boolean' }).notNull(),
  // Mirrors the DDL's DEFAULT 0. Without the default declared here, Drizzle
  // sends an explicit NULL when the value is absent — which is what restoring
  // a backup exported before this column existed does.
  onboardingCompleted: integer('onboarding_completed', { mode: 'boolean' })
    .notNull()
    .default(false),
  /**
   * SAF directory the user granted for automatic backups, or NULL while the
   * feature is off. Device-local — a URI from another phone means nothing here,
   * which is why importing a backup deliberately leaves this alone.
   */
  autoBackupUri: text('auto_backup_uri'),
  lastBackupAt: integer('last_backup_at', { mode: 'timestamp' }),
  /** Whether the PIN lock is on. Device-local: the PIN lives in SecureStore on this phone. */
  appLockEnabled: integer('app_lock_enabled', { mode: 'boolean' }).notNull().default(false),
  /** Seconds away from the app before the PIN is asked again: 0 (right away), 60 or 300. */
  appLockTimeoutSeconds: integer('app_lock_timeout_seconds').notNull().default(60),
  /** Hides the contents from the recent-apps list and blocks screenshots. Device-local. */
  screenPrivacyEnabled: integer('screen_privacy_enabled', { mode: 'boolean' })
    .notNull()
    .default(false),
});
