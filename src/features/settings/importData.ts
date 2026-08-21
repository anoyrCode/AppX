import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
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
import { rescheduleAllReminders } from '@/features/settings/reminderSync';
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
 */
export async function replaceAllData(
  db: BaseSQLiteDatabase<any, any>,
  snapshot: ExportSnapshot
): Promise<void> {
  db.delete(taskCompletions).run();
  db.delete(tasks).run();
  db.delete(billPayments).run();
  db.delete(bills).run();
  db.delete(goalAllocations).run();
  db.delete(goals).run();
  db.delete(budgets).run();
  db.delete(transactions).run();
  db.delete(categories).run();
  db.delete(wallets).run();
  db.delete(appSettings).run();

  const { data } = snapshot;
  if (data.wallets.length > 0) db.insert(wallets).values(data.wallets).run();
  if (data.categories.length > 0) db.insert(categories).values(data.categories).run();
  if (data.budgets.length > 0) db.insert(budgets).values(data.budgets).run();
  if (data.transactions.length > 0) db.insert(transactions).values(data.transactions).run();
  if (data.goals.length > 0) db.insert(goals).values(data.goals).run();
  if (data.goalAllocations.length > 0) db.insert(goalAllocations).values(data.goalAllocations).run();
  if (data.bills.length > 0) db.insert(bills).values(data.bills).run();
  if (data.billPayments.length > 0) db.insert(billPayments).values(data.billPayments).run();
  if (data.tasks.length > 0) db.insert(tasks).values(data.tasks).run();
  if (data.taskCompletions.length > 0) db.insert(taskCompletions).values(data.taskCompletions).run();
  db.insert(appSettings).values(data.appSettings).run();

  // Imported notificationIds belong to whatever device/OS instance produced
  // the export and are meaningless here — give every still-active bill/task
  // a fresh, real reminder on this device.
  await rescheduleAllReminders(db);
}

export interface ImportResult {
  imported: boolean;
}

/** Opens the document picker; returns null if the user cancels, otherwise imports the picked file. */
export async function pickAndImportFile(
  db: BaseSQLiteDatabase<any, any>
): Promise<ImportResult | null> {
  // copyToCacheDirectory (true by default, made explicit here) copies the
  // picked file into the app's cache directory — expo-file-system can't
  // always read a picker's raw uri immediately otherwise (e.g. an Android
  // content:// uri from a cloud-backed provider), per expo-document-picker's
  // own documented interaction with expo-file-system.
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
