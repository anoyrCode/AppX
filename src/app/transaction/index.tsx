import { router } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { ListState } from '@/components/ui/list-state';
import { TransactionListItem } from '@/components/transaction/TransactionListItem';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Spacing } from '@/constants/theme';
import { useCategories } from '@/features/category/useCategories';
import { useTransactions } from '@/features/transaction/useTransactions';
import { useWallets } from '@/features/wallet/useWallets';
import { useTabBarHeight } from '@/hooks/use-tab-bar-height';
import { useTheme } from '@/hooks/use-theme';
import type { Transaction } from '@/features/transaction/transactionRepository';

export default function TransactionHistoryScreen() {
  const theme = useTheme();
  const tabBarHeight = useTabBarHeight();
  const { transactions, loading } = useTransactions();
  const { wallets } = useWallets();
  const { categories } = useCategories();

  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories]
  );
  const walletById = useMemo(() => new Map(wallets.map((wallet) => [wallet.id, wallet])), [wallets]);

  const handlePress = useCallback((transaction: Transaction) => {
    router.push({ pathname: '/transaction/[id]', params: { id: transaction.id } });
  }, []);

  return (
    <Screen>
      <ScreenHeader
        title="Riwayat Transaksi"
        subtitle="Semua pemasukan dan pengeluaran"
        onBack={() => router.back()}
      />

      <FlatList
        data={transactions}
        keyExtractor={(transaction) => transaction.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.listContent, { paddingBottom: tabBarHeight + Spacing.four }]}
        renderItem={({ item }) => {
          const category = categoryById.get(item.categoryId);
          return (
            <TransactionListItem
              transaction={item}
              categoryName={category?.name ?? 'Tanpa kategori'}
              categoryColor={category?.color ?? theme.textSecondary}
              categoryIcon={category?.icon ?? 'ellipsis-horizontal'}
              walletName={walletById.get(item.walletId)?.name ?? 'Wallet terhapus'}
              onPress={handlePress}
            />
          );
        }}
        ListEmptyComponent={
          <ListState
            loading={loading}
            icon="receipt-outline"
            title="Belum ada transaksi"
            body="Catat transaksi pertama lewat tombol + di tengah navigasi bawah."
          />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  listContent: { gap: Spacing.two },
});
