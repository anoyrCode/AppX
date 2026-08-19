import { useCallback, useEffect, useMemo, useState } from 'react';
import { useDb } from '@/db/DbProvider';
import { createWalletRepository, type CreateWalletInput, type Wallet } from './walletRepository';

export function useWallets() {
  const db = useDb();
  const repo = useMemo(() => createWalletRepository(db), [db]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const all = await repo.findAll();
    setWallets(all);
    setLoading(false);
  }, [repo]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const createWallet = useCallback(
    async (input: CreateWalletInput) => {
      await repo.create(input);
      await refresh();
    },
    [repo, refresh]
  );

  const updateWallet = useCallback(
    async (id: string, input: Partial<CreateWalletInput>) => {
      await repo.update(id, input);
      await refresh();
    },
    [repo, refresh]
  );

  const removeWallet = useCallback(
    async (id: string) => {
      await repo.remove(id);
      await refresh();
    },
    [repo, refresh]
  );

  const totalBalance = useMemo(
    () => wallets.reduce((sum, wallet) => sum + wallet.initialBalance, 0),
    [wallets]
  );

  return { wallets, loading, totalBalance, refresh, createWallet, updateWallet, removeWallet };
}
