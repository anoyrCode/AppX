import { router } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { TransactionListItem } from '@/components/transaction/TransactionListItem';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useCategories } from '@/features/category/useCategories';
import { useTransactions } from '@/features/transaction/useTransactions';
import { useWallets } from '@/features/wallet/useWallets';
import { useTheme } from '@/hooks/use-theme';
import type { Transaction } from '@/features/transaction/transactionRepository';

export default function TransactionHistoryScreen() {
  const theme = useTheme();
  const { transactions, loading } = useTransactions();
  const { wallets } = useWallets();
  const { categories } = useCategories();

  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories]
  );
  const walletById = useMemo(() => new Map(wallets.map((wallet) => [wallet.id, wallet])), [wallets]);

  const handlePress = (transaction: Transaction) => {
    router.push({ pathname: '/transaction/[id]', params: { id: transaction.id } });
  };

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
        contentContainerStyle={styles.listContent}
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
          loading ? null : (
            <View style={styles.empty}>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>Belum ada transaksi</Text>
              <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
                Catat transaksi pertama lewat tombol + di tengah navigasi bawah.
              </Text>
            </View>
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  listContent: { gap: Spacing.two, paddingBottom: BottomTabInset + Spacing.four },
  empty: { alignItems: 'center', gap: Spacing.one, paddingVertical: Spacing.five },
  emptyTitle: { fontSize: 16, fontWeight: '600' },
  emptyBody: { fontSize: 13, textAlign: 'center', maxWidth: 280, lineHeight: 19 },
});
