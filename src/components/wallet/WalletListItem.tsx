import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, useColorScheme } from 'react-native';
import { Colors, Spacing } from '@/constants/theme';
import { formatCurrency } from '@/lib/formatCurrency';
import type { Wallet, WalletType } from '@/features/wallet/walletRepository';

const WALLET_ICONS: Record<WalletType, keyof typeof Ionicons.glyphMap> = {
  cash: 'cash-outline',
  bank: 'business-outline',
  ewallet: 'wallet-outline',
  credit_card: 'card-outline',
};

export interface WalletListItemProps {
  wallet: Wallet;
  onPress?: (wallet: Wallet) => void;
}

export function WalletListItem({ wallet, onPress }: WalletListItemProps) {
  const colors = Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];

  return (
    <Pressable
      testID={`wallet-item-${wallet.id}`}
      onPress={() => onPress?.(wallet)}
      style={[styles.container, { borderColor: colors.border }]}>
      <Ionicons name={WALLET_ICONS[wallet.type]} size={24} color={colors.primary} />
      <Text style={[styles.name, { color: colors.text }]}>{wallet.name}</Text>
      <Text style={[styles.balance, { color: colors.text }]}>{formatCurrency(wallet.initialBalance)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderBottomWidth: 1,
    gap: Spacing.two,
  },
  name: { flex: 1, fontSize: 16, fontWeight: '500' },
  balance: { fontSize: 16, fontWeight: '600' },
});
