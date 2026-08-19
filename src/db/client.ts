import * as SQLite from 'expo-sqlite';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import { getOrCreateEncryptionKey } from './getEncryptionKey';

export async function createAppDb() {
  const encryptionKey = await getOrCreateEncryptionKey();
  const expoDb = await SQLite.openDatabaseAsync('appx.db');
  await expoDb.execAsync(`PRAGMA key = '${encryptionKey}'`);
  return drizzle(expoDb);
}

export type AppDb = Awaited<ReturnType<typeof createAppDb>>;
