import React, { createContext, useContext, useEffect, useState } from 'react';
import { createCategoryRepository } from '@/features/category/categoryRepository';
import { createAppDb, type AppDb } from './client';
import { runMigrations } from './migrations';

const DbContext = createContext<AppDb | null>(null);

export function DbProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<AppDb | null>(null);

  useEffect(() => {
    createAppDb().then(async (instance) => {
      runMigrations(instance);
      await createCategoryRepository(instance).seedDefaults();
      setDb(instance);
    });
  }, []);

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
