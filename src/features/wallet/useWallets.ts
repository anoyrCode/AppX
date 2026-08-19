import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useDb } from '@/db/DbProvider';
import { createTransactionRepository } from '@/features/transaction/transactionRepository';
import { createWalletRepository, type CreateWalletInput, type Wallet } from './walletRepository';

/** A wallet with its spendable balance: starting balance plus transaction net. */
export type WalletWithBalance = Wallet & { balance: number };

export function useWallets() {
  const db = useDb();
  const walletRepo = useMemo(() => createWalletRepository(db), [db]);
  const transactionRepo = useMemo(() => createTransactionRepository(db), [db]);
  const [wallets, setWallets] = useState<WalletWithBalance[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const [all, net] = await Promise.all([walletRepo.findAll(), transactionRepo.netByWallet()]);
    setWallets(
      all.map((wallet) => ({ ...wallet, balance: wallet.initialBalance + (net[wallet.id] ?? 0) }))
    );
    setLoading(false);
  }, [walletRepo, transactionRepo]);

  // Tab screens stay mounted, so reload on focus rather than only on mount —
  // otherwise this data goes stale as soon as another screen changes it.
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const createWallet = useCallback(
    async (input: CreateWalletInput) => {
      await walletRepo.create(input);
      await refresh();
    },
    [walletRepo, refresh]
  );

  const updateWallet = useCallback(
    async (id: string, input: Partial<CreateWalletInput>) => {
      await walletRepo.update(id, input);
      await refresh();
    },
    [walletRepo, refresh]
  );

  const removeWallet = useCallback(
    async (id: string) => {
      await walletRepo.remove(id);
      await refresh();
    },
    [walletRepo, refresh]
  );

  const totalBalance = useMemo(
    () => wallets.reduce((sum, wallet) => sum + wallet.balance, 0),
    [wallets]
  );

  return { wallets, loading, totalBalance, refresh, createWallet, updateWallet, removeWallet };
}
