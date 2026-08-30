import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { PressableScale } from '@/components/ui/pressable-scale';
import { IconBadge } from '@/components/ui/icon-badge';
import { Spacing } from '@/constants/theme';
import { withAlpha } from '@/features/category/categoryOptions';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/lib/formatCurrency';
import { formatDate } from '@/lib/formatDate';
import type { Transaction } from '@/features/transaction/transactionRepository';

export interface TransactionListItemProps {
  transaction: Transaction;
  categoryName: string;
  categoryColor: string;
  categoryIcon: string;
  walletName: string;
  onPress?: (transaction: Transaction) => void;
}

/**
 * Memoized so a screen re-render for reasons unrelated to this row — a filter
 * tap, a focus refresh — doesn't reformat this row's currency and date from
 * scratch. Every list screen defines renderItem inline, which produces a
 * fresh element each time regardless; memo is what lets React bail out when
 * the props it actually receives are unchanged.
 */
export const TransactionListItem = memo(function TransactionListItem({
  transaction,
  categoryName,
  categoryColor,
  categoryIcon,
  walletName,
  onPress,
}: TransactionListItemProps) {
  const theme = useTheme();
  const isExpense = transaction.type === 'expense';
  const signedAmount = isExpense ? -transaction.amount : transaction.amount;

  return (
    <PressableScale
      testID={`transaction-item-${transaction.id}`}
      accessibilityRole="button"
      onPress={() => onPress?.(transaction)}>
      <Card style={styles.card}>
        <IconBadge
          name={categoryIcon as keyof typeof Ionicons.glyphMap}
          color={categoryColor}
          background={withAlpha(categoryColor, 0.14)}
        />
        <View style={styles.text}>
          <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
            {categoryName}
          </Text>
          <Text style={[styles.meta, { color: theme.textSecondary }]} numberOfLines={1}>
            {/* Built by joining only the parts that exist — otherwise a missing
                note or wallet leaves a dangling " · " separator. */}
            {[transaction.note, walletName, formatDate(transaction.occurredAt)]
              .filter((part) => part && part.length > 0)
              .join(' · ')}
          </Text>
        </View>
        <Text style={[styles.amount, { color: isExpense ? theme.expense : theme.income }]}>
          {formatCurrency(signedAmount)}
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
  text: { flex: 1, gap: 2 },
  title: { fontSize: 15, fontWeight: '600' },
  meta: { fontSize: 12 },
  amount: { fontSize: 15, fontWeight: '700' },
});
