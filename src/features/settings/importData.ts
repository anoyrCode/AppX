import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';

import {
  appSettings,
  billPayments,
  bills,
  budgets,
  categories,
  goalAllocations,
  goals,
  taskCompletions,
  tasks,
  transactions,
  wallets,
} from '@/db/schema';
import { notifyAppSettingsChanged } from '@/features/settings/appSettingsEvents';
import { createAppSettingsRepository } from '@/features/settings/appSettingsRepository';
import { suppressNextRelock } from '@/features/security/appLockGuard';
import {
  cancelAllReminders,
  remindersAreEnabled,
  rescheduleAllReminders,
} from '@/features/settings/reminderSync';
import { cancelBillReminder } from '@/features/bill/billNotifications';
import { cancelTaskReminder } from '@/features/task/taskNotifications';
import type { ExportSnapshot } from './exportData';

const REQUIRED_TABLES = [
  'wallets',
  'categories',
  'transactions',
  'budgets',
  'goals',
  'goalAllocations',
  'bills',
  'billPayments',
  'tasks',
  'taskCompletions',
  'appSettings',
] as const;

const DATE_FIELDS_BY_TABLE: Record<string, string[]> = {
  wallets: ['createdAt'],
  categories: ['createdAt'],
  transactions: ['occurredAt', 'createdAt'],
  budgets: ['createdAt'],
  goals: ['targetDate', 'createdAt'],
  goalAllocations: ['occurredAt', 'createdAt'],
  bills: ['dueDate', 'recurrenceEndDate', 'createdAt'],
  billPayments: ['paidAt', 'createdAt'],
  tasks: ['dueDate', 'recurrenceEndDate', 'createdAt'],
  taskCompletions: ['completedAt', 'createdAt'],
};

function reviveDates<T extends Record<string, unknown>>(row: T, dateFields: string[]): T {
  const revived: Record<string, unknown> = { ...row };
  for (const field of dateFields) {
    const value = revived[field];
    revived[field] = value == null ? null : new Date(value as string);
  }
  return revived as T;
}

/** Validates the parsed JSON's shape and revives every date field back into a real Date. */
export function parseImportSnapshot(raw: unknown): ExportSnapshot {
  if (typeof raw !== 'object' || raw === null) {
    throw new Error('Format file backup tidak dikenali.');
  }
  const candidate = raw as { version?: unknown; data?: unknown };
  if (candidate.version !== 1) {
    throw new Error('Versi file backup tidak didukung.');
  }
  if (typeof candidate.data !== 'object' || candidate.data === null) {
    throw new Error('Format file backup tidak dikenali.');
  }
  const data = candidate.data as Record<string, unknown>;
  for (const table of REQUIRED_TABLES) {
    if (!(table in data)) {
      throw new Error('Format file backup tidak dikenali.');
    }
  }

  const revivedData: Record<string, unknown> = { ...data };
  for (const table of Object.keys(DATE_FIELDS_BY_TABLE)) {
    const rows = data[table];
    if (Array.isArray(rows)) {
      revivedData[table] = rows.map((row) => reviveDates(row, DATE_FIELDS_BY_TABLE[table]));
    }
  }

  return { ...(candidate as ExportSnapshot), data: revivedData as ExportSnapshot['data'] };
}

/**
 * Deletes every row in every table, then inserts the snapshot's rows with
 * their original id/createdAt preserved — repositories always mint a fresh
 * id on .create(), which would break every foreign key in imported data, so
 * this writes directly against the schema tables instead. Insert order is
 * parents-before-children to satisfy foreign keys.
 *
 * The delete+insert runs inside a single DB transaction: a malformed or
 * partially-invalid snapshot can fail partway through the inserts (e.g. a
 * row with the wrong shape), and without a transaction that would leave the
 * user's original data already deleted with nothing usable in its place —
 * silent, unrecoverable data loss. The transaction callback must stay
 * synchronous (drizzle's sqlite transaction() is sync), so
 * rescheduleAllReminders runs after it commits, not inside it.
 */
export async function replaceAllData(
  db: BaseSQLiteDatabase<any, any>,
  snapshot: ExportSnapshot
): Promise<void> {
  const { data } = snapshot;

  // Read before the delete below wipes the row: the auto-backup grant and the app
  // lock settings belong to this install, not to the file being restored, so
  // importing a backup must not quietly switch auto-backup or the lock off (the
  // PIN is in this phone's SecureStore, not in the file). On a device that never chose a
  // folder these are already null, which is the right answer there too.
  const {
    autoBackupUri,
    lastBackupAt,
    appLockEnabled,
    appLockTimeoutSeconds,
    screenPrivacyEnabled,
  } = await createAppSettingsRepository(db).get();

  // The reminders the OS is holding for the rows about to be deleted. Their ids
  // live only on those rows, so once the delete runs nothing could cancel them,
  // and they would go off for bills and tasks that no longer exist.
  const withReminder = (rows: { notificationId: string | null }[]) =>
    rows.flatMap(({ notificationId }) => (notificationId ? [notificationId] : []));
  const replacedBillReminders = withReminder(
    db.select({ notificationId: bills.notificationId }).from(bills).all() as {
      notificationId: string | null;
    }[]
  );
  const replacedTaskReminders = withReminder(
    db.select({ notificationId: tasks.notificationId }).from(tasks).all() as {
      notificationId: string | null;
    }[]
  );

  db.transaction((tx) => {
    tx.delete(taskCompletions).run();
    tx.delete(tasks).run();
    tx.delete(billPayments).run();
    tx.delete(bills).run();
    tx.delete(goalAllocations).run();
    tx.delete(goals).run();
    tx.delete(budgets).run();
    tx.delete(transactions).run();
    tx.delete(categories).run();
    tx.delete(wallets).run();
    tx.delete(appSettings).run();

    if (data.wallets.length > 0) tx.insert(wallets).values(data.wallets).run();
    if (data.categories.length > 0) tx.insert(categories).values(data.categories).run();
    if (data.budgets.length > 0) tx.insert(budgets).values(data.budgets).run();
    if (data.transactions.length > 0) tx.insert(transactions).values(data.transactions).run();
    if (data.goals.length > 0) tx.insert(goals).values(data.goals).run();
    if (data.goalAllocations.length > 0) tx.insert(goalAllocations).values(data.goalAllocations).run();
    if (data.bills.length > 0) tx.insert(bills).values(data.bills).run();
    if (data.billPayments.length > 0) tx.insert(billPayments).values(data.billPayments).run();
    if (data.tasks.length > 0) tx.insert(tasks).values(data.tasks).run();
    if (data.taskCompletions.length > 0) tx.insert(taskCompletions).values(data.taskCompletions).run();
    tx.insert(appSettings)
      .values({
        ...data.appSettings,
        autoBackupUri,
        lastBackupAt,
        appLockEnabled,
        appLockTimeoutSeconds,
        screenPrivacyEnabled,
      })
      .run();
  });

  // The settings row was written directly above rather than through the
  // repository, so nothing has announced the change yet — without this the
  // imported theme would not take effect until the next launch.
  notifyAppSettingsChanged();

  // Only now that the import has committed: a failed one keeps its rows, and
  // with them their reminders.
  for (const notificationId of replacedBillReminders) {
    await cancelBillReminder(notificationId);
  }
  for (const notificationId of replacedTaskReminders) {
    await cancelTaskReminder(notificationId);
  }

  // Imported notificationIds belong to whatever device/OS instance produced
  // the export and are meaningless here — give every still-active bill/task
  // a fresh, real reminder on this device, unless the imported settings have
  // reminders switched off, in which case those foreign ids are just cleared.
  if (await remindersAreEnabled(db)) {
    await rescheduleAllReminders(db);
  } else {
    await cancelAllReminders(db);
  }
}

export interface ImportResult {
  imported: boolean;
}

/** Opens the document picker; returns null if the user cancels, otherwise imports the picked file. */
export async function pickAndImportFile(
  db: BaseSQLiteDatabase<any, any>
): Promise<ImportResult | null> {
  // Required here rather than at the top of the file: these are native modules,
  // and a build that lacks them throws on import. At module scope that would
  // break every importer of this file — the Settings screen pulls it in, so a
  // single unavailable module would take the whole screen down, navigation and
  // all. Deferred, the failure is contained to the one action that needs them.
  const DocumentPicker = require('expo-document-picker') as typeof import('expo-document-picker');
  const { File } = require('expo-file-system') as typeof import('expo-file-system');

  // copyToCacheDirectory (true by default, made explicit here) copies the
  // picked file into the app's cache directory — expo-file-system can't
  // always read a picker's raw uri immediately otherwise (e.g. an Android
  // content:// uri from a cloud-backed provider), per expo-document-picker's
  // own documented interaction with expo-file-system.
  // The picker is an activity of its own: leaving for it must not count as
  // leaving the app, or the import confirmation could end up behind the PIN screen.
  suppressNextRelock();
  const result = await DocumentPicker.getDocumentAsync({
    type: 'application/json',
    copyToCacheDirectory: true,
  });
  if (result.canceled || !result.assets?.[0]) {
    return null;
  }

  const file = new File(result.assets[0].uri);
  const raw = JSON.parse(file.textSync());
  const snapshot = parseImportSnapshot(raw);
  await replaceAllData(db, snapshot);

  return { imported: true };
}
