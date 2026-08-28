import React, { createContext, useContext, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { createCategoryRepository } from '@/features/category/categoryRepository';
import { createAppDb, type AppDb } from './client';
import { runMigrations } from './migrations';

const DbContext = createContext<AppDb | null>(null);

export function DbProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<AppDb | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const instance = await createAppDb();
        runMigrations(instance);
        await createCategoryRepository(instance).seedDefaults();
        if (active) {
          setDb(instance);
        }
      } catch (cause) {
        // Everything else — including the overlay that hides the native
        // splash — mounts below this provider, so a swallowed failure here
        // leaves the app sitting on the splash screen for good with nothing
        // to explain it. Say so instead.
        if (active) {
          setError(cause instanceof Error ? cause.message : String(cause));
        }
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  if (error !== null) {
    // The splash is still up at this point and is hidden further down the
    // tree, which never mounts now — take it down here or the message stays
    // invisible behind it.
    SplashScreen.hideAsync().catch(() => undefined);

    return (
      <View testID="db-error" style={styles.container}>
        <Text style={styles.title}>Gagal membuka database</Text>
        <Text style={styles.body}>
          Data kamu tidak bisa dibuka saat ini. Coba tutup aplikasi lalu buka lagi.
        </Text>
        <Text style={styles.detail}>{error}</Text>
      </View>
    );
  }

  if (!db) {
    return null;
  }

  return <DbContext.Provider value={db}>{children}</DbContext.Provider>;
}

export function useDb(): AppDb {
  const db = useContext(DbContext);
  if (!db) {
    throw new Error('useDb must be used within DbProvider');
  }
  return db;
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
  title: { fontSize: 17, fontWeight: '700', textAlign: 'center' },
  body: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  detail: { fontSize: 11, opacity: 0.6, textAlign: 'center', marginTop: 8 },
});
