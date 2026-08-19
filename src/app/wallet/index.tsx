import { router } from 'expo-router';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { WalletListItem } from '@/components/wallet/WalletListItem';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useWallets } from '@/features/wallet/useWallets';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/lib/formatCurrency';
import type { Wallet } from '@/features/wallet/walletRepository';

export default function WalletScreen() {
  const theme = useTheme();
  const { wallets, loading, totalBalance } = useWallets();

  const handlePressWallet = (wallet: Wallet) => {
    router.push({ pathname: '/wallet/[id]', params: { id: wallet.id } });
  };

  return (
    <Screen>
      <ScreenHeader title="Wallet" subtitle="Semua sumber dana kamu" />

      <FlatList
        data={wallets}
        keyExtractor={(wallet) => wallet.id}
        renderItem={({ item }) => <WalletListItem wallet={item} onPress={handlePressWallet} />}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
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
          loading ? null : (
            <View style={styles.empty}>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>Belum ada wallet</Text>
              <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
                Tambahkan sumber dana pertama kamu untuk mulai mencatat.
              </Text>
            </View>
          )
        }
        ListFooterComponent={
          <Button
            testID="wallet-add-button"
            label="+ Tambah Wallet"
            variant="ghost"
            onPress={() => router.push('/wallet/new')}
            style={styles.addButton}
          />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  listContent: {
    gap: Spacing.two,
    paddingBottom: BottomTabInset + Spacing.four,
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
  empty: { alignItems: 'center', gap: Spacing.one, paddingVertical: Spacing.five },
  emptyTitle: { fontSize: 16, fontWeight: '600' },
  emptyBody: { fontSize: 13, textAlign: 'center', maxWidth: 260, lineHeight: 19 },
  addButton: { marginTop: Spacing.two },
});
