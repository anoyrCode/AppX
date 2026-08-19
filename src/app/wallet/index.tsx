import { router } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { Colors, Spacing } from '@/constants/theme';
import { formatCurrency } from '@/lib/formatCurrency';
import { useWallets } from '@/features/wallet/useWallets';
import { WalletListItem } from '@/components/wallet/WalletListItem';
import type { Wallet } from '@/features/wallet/walletRepository';

export default function WalletScreen() {
  const colors = Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
  const { wallets, loading, totalBalance } = useWallets();

  const handlePressWallet = (wallet: Wallet) => {
    router.push({ pathname: '/wallet/[id]', params: { id: wallet.id } });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.heading, { color: colors.text }]}>Wallet</Text>

      <View style={[styles.totalCard, { backgroundColor: colors.primary }]}>
        <Text style={styles.totalLabel}>Total Balance</Text>
        <Text style={styles.totalAmount}>{formatCurrency(totalBalance)}</Text>
      </View>

      <FlatList
        data={wallets}
        keyExtractor={(wallet) => wallet.id}
        renderItem={({ item }) => <WalletListItem wallet={item} onPress={handlePressWallet} />}
        ListEmptyComponent={
          !loading ? <Text style={{ color: colors.textSecondary }}>Belum ada wallet.</Text> : null
        }
      />

      <Pressable
        testID="wallet-add-button"
        onPress={() => router.push('/wallet/new')}
        style={[styles.addButton, { backgroundColor: colors.primary }]}>
        <Text style={styles.addButtonText}>+ Tambah Wallet</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: Spacing.three },
  heading: { fontSize: 24, fontWeight: '700', marginBottom: Spacing.two },
  totalCard: { borderRadius: Spacing.three, padding: Spacing.three, marginBottom: Spacing.three },
  totalLabel: { color: '#FFFFFF', fontSize: 14 },
  totalAmount: { color: '#FFFFFF', fontSize: 28, fontWeight: '700' },
  addButton: { padding: Spacing.three, borderRadius: Spacing.two, alignItems: 'center', marginTop: Spacing.two },
  addButtonText: { color: '#FFFFFF', fontWeight: '700' },
});
