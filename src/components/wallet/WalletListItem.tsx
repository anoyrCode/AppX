import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Card } from '@/components/ui/card';
import { PressableScale } from '@/components/ui/pressable-scale';
import { IconBadge } from '@/components/ui/icon-badge';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/lib/formatCurrency';
import type { WalletWithBalance } from '@/features/wallet/useWallets';
import type { WalletType } from '@/features/wallet/walletRepository';

const WALLET_ICONS: Record<WalletType, keyof typeof Ionicons.glyphMap> = {
  cash: 'cash-outline',
  bank: 'business-outline',
  ewallet: 'phone-portrait-outline',
  credit_card: 'card-outline',
};

/** Each fund source gets its own hue so rows are scannable without reading. */
const WALLET_TINTS: Record<WalletType, { glyph: string; wash: string }> = {
  cash: { glyph: '#1F9D55', wash: '#E4F3EA' },
  bank: { glyph: '#2563EB', wash: '#E5EDFD' },
  ewallet: { glyph: '#0891B2', wash: '#E0F3F8' },
  credit_card: { glyph: '#7C3AED', wash: '#EEE8FD' },
};

export interface WalletListItemProps {
  wallet: WalletWithBalance;
  onPress?: (wallet: WalletWithBalance) => void;
}

export const WalletListItem = memo(function WalletListItem({ wallet, onPress }: WalletListItemProps) {
  const theme = useTheme();
  const tint = WALLET_TINTS[wallet.type];
  const isNegative = wallet.balance < 0;

  return (
    <PressableScale
      testID={`wallet-item-${wallet.id}`}
      accessibilityRole="button"
      onPress={() => onPress?.(wallet)}>
      <Card style={styles.card}>
        <IconBadge name={WALLET_ICONS[wallet.type]} color={tint.glyph} background={tint.wash} />
        <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
          {wallet.name}
        </Text>
        <Text style={[styles.balance, { color: isNegative ? theme.expense : theme.text }]}>
          {formatCurrency(wallet.balance)}
        </Text>
      </Card>
    </PressableScale>
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.two + 2,
  },
  name: { flex: 1, fontSize: 15, fontWeight: '600' },
  balance: { fontSize: 15, fontWeight: '700' },
});
