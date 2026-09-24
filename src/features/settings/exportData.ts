import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';

import { createAppSettingsRepository } from '@/features/settings/appSettingsRepository';
import { suppressNextRelock } from '@/features/security/appLockGuard';
import { exportFileName, pruneStaleExports } from '@/features/settings/exportCache';
import { createBillPaymentRepository } from '@/features/bill/billPaymentRepository';
import { createBillRepository } from '@/features/bill/billRepository';
import { createBudgetRepository } from '@/features/budget/budgetRepository';
import { createCategoryRepository } from '@/features/category/categoryRepository';
import { createGoalAllocationRepository } from '@/features/goal/goalAllocationRepository';
import { createGoalRepository } from '@/features/goal/goalRepository';
import { createTaskCompletionRepository } from '@/features/task/taskCompletionRepository';
import { createTaskRepository } from '@/features/task/taskRepository';
import { createTransactionRepository } from '@/features/transaction/transactionRepository';
import { createWalletRepository } from '@/features/wallet/walletRepository';
import type { Bill } from '@/features/bill/billRepository';
import type { BillPayment } from '@/features/bill/billPaymentRepository';
import type { Budget } from '@/features/budget/budgetRepository';
import type { Category } from '@/features/category/categoryRepository';
import type { Goal } from '@/features/goal/goalRepository';
import type { GoalAllocation } from '@/features/goal/goalAllocationRepository';
import type { Task } from '@/features/task/taskRepository';
import type { TaskCompletion } from '@/features/task/taskCompletionRepository';
import type { Transaction } from '@/features/transaction/transactionRepository';
import type { Wallet } from '@/features/wallet/walletRepository';
import type { AppSettingsRow } from '@/features/settings/appSettingsRepository';

/**
 * The settings worth carrying between devices.
 *
 * The auto-backup folder and the time it last ran are deliberately absent:
 * a SAF grant belongs to one install on one device, so it would be useless
 * anywhere else — and it names where the user keeps their finances, which has
 * no business travelling inside a file they hand around.
 *
 * The app lock settings are left out for the same reason: they describe how this
 * phone's lock behaves, and the PIN they refer to never leaves its SecureStore.
 */
export type ExportedAppSettings = Omit<
  AppSettingsRow,
  | 'autoBackupUri'
  | 'lastBackupAt'
  | 'appLockEnabled'
  | 'appLockTimeoutSeconds'
  | 'screenPrivacyEnabled'
>;

export interface ExportSnapshot {
  version: 1;
  exportedAt: string;
  data: {
    wallets: Wallet[];
    categories: Category[];
    transactions: Transaction[];
    budgets: Budget[];
    goals: Goal[];
    goalAllocations: GoalAllocation[];
    bills: Bill[];
    billPayments: BillPayment[];
    tasks: Task[];
    taskCompletions: TaskCompletion[];
    appSettings: ExportedAppSettings;
  };
}

export async function buildExportSnapshot(db: BaseSQLiteDatabase<any, any>): Promise<ExportSnapshot> {
  const [
    wallets,
    categories,
    transactions,
    budgets,
    goals,
    goalAllocations,
    bills,
    billPayments,
    tasks,
    taskCompletions,
    appSettingsRow,
  ] = await Promise.all([
    createWalletRepository(db).findAll(),
    createCategoryRepository(db).findAll(),
    createTransactionRepository(db).findAll(),
    createBudgetRepository(db).findAll(),
    createGoalRepository(db).findAll(),
    createGoalAllocationRepository(db).findAll(),
    createBillRepository(db).findAll(),
    createBillPaymentRepository(db).findAll(),
    createTaskRepository(db).findAll(),
    createTaskCompletionRepository(db).findAll(),
    createAppSettingsRepository(db).get(),
  ]);

  const {
    autoBackupUri: _autoBackupUri,
    lastBackupAt: _lastBackupAt,
    appLockEnabled: _appLockEnabled,
    appLockTimeoutSeconds: _appLockTimeoutSeconds,
    screenPrivacyEnabled: _screenPrivacyEnabled,
    ...exportableSettings
  } = appSettingsRow;

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      wallets,
      categories,
      transactions,
      budgets,
      goals,
      goalAllocations,
      bills,
      billPayments,
      tasks,
      taskCompletions,
      appSettings: exportableSettings,
    },
  };
}

/**
 * Writes the snapshot out and hands it to the share sheet.
 *
 * The file goes to the cache directory, not the document directory: it is
 * plaintext financial data whose only purpose is to be passed to whatever the
 * user shares it to. In the document directory every export would be kept
 * indefinitely — an unbounded pile of unencrypted copies of a database that
 * is otherwise held under SQLCipher. Cache lets the system reclaim them.
 */
export async function exportDataToFile(snapshot: ExportSnapshot): Promise<void> {
  // Required here rather than at the top of the file: these are native modules,
  // and a build that lacks them throws on import. At module scope that would
  // break every importer of this file — the Settings screen pulls it in, so a
  // single unavailable module would take the whole screen down, navigation and
  // all. Deferred, the failure is contained to the one action that needs them.
  const { File, Paths } = require('expo-file-system') as typeof import('expo-file-system');
  const Sharing = require('expo-sharing') as typeof import('expo-sharing');

  // Exports from earlier runs are plaintext copies that nothing else removes.
  pruneStaleExports();

  const file = new File(Paths.cache, exportFileName());
  file.write(JSON.stringify(snapshot, null, 2));
  // The share sheet is an activity of its own: leaving for it must not count as
  // leaving the app, or coming back would raise the PIN screen.
  suppressNextRelock();
  await Sharing.shareAsync(file.uri);
}
