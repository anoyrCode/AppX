import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { TransactionForm } from '@/components/transaction/TransactionForm';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Spacing } from '@/constants/theme';
import { useCategories } from '@/features/category/useCategories';
import { useTransactions } from '@/features/transaction/useTransactions';
import { useWallets } from '@/features/wallet/useWallets';
import { useTheme } from '@/hooks/use-theme';
import { startOfDay } from '@/lib/formatDate';
import type { CreateTransactionInput } from '@/features/transaction/transactionRepository';

export default function AddTransactionScreen() {
  const theme = useTheme();
  const { createTransaction } = useTransactions();
  const { wallets } = useWallets();
  const { categories } = useCategories();

  // This screen is a tab, and tabs stay mounted after `router.back()`, so the
  // form's own state would still be sitting there the next time "+" is tapped —
  // the last entry pre-filled, one tap from being recorded twice. Remounting the
  // form (by changing its key) is the way to give it a fresh start.
  const [saves, setSaves] = useState(0);
  // The form also fixes "Hari ini" at the moment it mounts, so one left over
  // from yesterday would quietly file today's entry under yesterday. Coming
  // back on a new day starts a fresh form; the same day keeps a half-typed one.
  const [day, setDay] = useState(() => startOfDay(new Date()).getTime());
  useFocusEffect(
    useCallback(() => {
      setDay(startOfDay(new Date()).getTime());
    }, [])
  );

  const handleSubmit = async (input: CreateTransactionInput) => {
    await createTransaction(input);
    router.back();
    setSaves((count) => count + 1);
  };

  if (wallets.length === 0) {
    return (
      <Screen>
        <ScreenHeader title="Catat Transaksi" subtitle="Pemasukan atau pengeluaran" />
        <Card style={styles.card}>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>Buat wallet dulu</Text>
          <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
            Transaksi perlu sumber dana. Tambahkan wallet di tab Wallet, lalu kembali ke sini.
          </Text>
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader title="Catat Transaksi" subtitle="Pemasukan atau pengeluaran" />
      <TransactionForm
        key={`${saves}:${day}`}
        wallets={wallets.map((wallet) => ({ id: wallet.id, label: wallet.name }))}
        categories={categories.map((category) => ({
          id: category.id,
          label: category.name,
          color: category.color,
          type: category.type,
        }))}
        submitLabel="Simpan Transaksi"
        onSubmit={handleSubmit}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.one },
  emptyTitle: { fontSize: 16, fontWeight: '600' },
  emptyBody: { fontSize: 13, lineHeight: 19 },
});
