import { router } from 'expo-router';
import { useCallback } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { ListState } from '@/components/ui/list-state';
import { WalletListItem } from '@/components/wallet/WalletListItem';
import { Spacing } from '@/constants/theme';
import { useWallets } from '@/features/wallet/useWallets';
import { useTabBarHeight } from '@/hooks/use-tab-bar-height';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/lib/formatCurrency';
import type { Wallet } from '@/features/wallet/walletRepository';

export default function WalletScreen() {
  const theme = useTheme();
  const tabBarHeight = useTabBarHeight();
  const { wallets, loading, totalBalance } = useWallets();

  const handlePressWallet = useCallback((wallet: Wallet) => {
    router.push({ pathname: '/wallet/[id]', params: { id: wallet.id } });
  }, []);

  return (
    <Screen>
      <ScreenHeader title="Wallet" subtitle="Semua sumber dana kamu" />

      <FlatList
        data={wallets}
        keyExtractor={(wallet) => wallet.id}
        renderItem={({ item }) => <WalletListItem wallet={item} onPress={handlePressWallet} />}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.listContent, { paddingBottom: tabBarHeight + Spacing.four }]}
        ListHeaderComponent={
          <Card style={styles.totalCard}>
            <Text style={[styles.totalLabel, { color: theme.textSecondary }]}>Total Balance</Text>
            <Text style={[styles.totalAmount, { color: theme.text }]}>
              {formatCurrency(totalBalance)}
            </Text>
            <Text style={[styles.totalMeta, { color: theme.textSecondary }]}>
              {wallets.length} wallet tercatat
            </Text>
          </Card>
        }
        ListEmptyComponent={
          <ListState
            loading={loading}
            icon="wallet-outline"
            title="Belum ada wallet"
            body="Tambahkan sumber dana pertama kamu untuk mulai mencatat."
            actionLabel="+ Tambah Wallet"
            onAction={() => router.push('/wallet/new')}
          />
        }
        ListFooterComponent={
          // The empty state already offers this action, so avoid showing it twice.
          wallets.length === 0 ? null : (
            <Button
              testID="wallet-add-button"
              label="+ Tambah Wallet"
              variant="ghost"
              onPress={() => router.push('/wallet/new')}
              style={styles.addButton}
            />
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  listContent: {
    gap: Spacing.two,
  },
  totalCard: {
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.four,
    marginBottom: Spacing.one,
  },
  totalLabel: { fontSize: 13, fontWeight: '500' },
  totalAmount: { fontSize: 32, fontWeight: '700', letterSpacing: -0.8 },
  totalMeta: { fontSize: 12 },
  addButton: { marginTop: Spacing.two },
});
