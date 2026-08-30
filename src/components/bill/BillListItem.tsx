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
import type { BillProgress } from '@/features/bill/calculateBillStatus';

export interface BillListItemProps {
  progress: BillProgress;
  onPress?: (progress: BillProgress) => void;
}

export const BillListItem = memo(function BillListItem({ progress, onPress }: BillListItemProps) {
  const theme = useTheme();
  const isOverdue = progress.status === 'overdue';
  const isPaid = progress.status === 'paid';

  const dateColor = isOverdue ? theme.expense : theme.textSecondary;
  const amountColor = isOverdue ? theme.expense : theme.text;

  return (
    <PressableScale
      testID={`bill-item-${progress.bill.id}`}
      accessibilityRole="button"
      onPress={() => onPress?.(progress)}>
      <Card style={styles.card}>
        <IconBadge
          name={isPaid ? 'checkmark-circle' : isOverdue ? 'alert-circle' : 'receipt-outline'}
          color={isOverdue ? theme.expense : theme.primary}
          background={isOverdue ? withAlpha(theme.expense, 0.14) : theme.primarySoft}
        />
        <View style={styles.text}>
          <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
            {progress.bill.name}
          </Text>
          <Text style={[styles.date, { color: dateColor }]}>{formatDate(progress.nextDueDate)}</Text>
        </View>
        <Text style={[styles.amount, { color: amountColor }]}>{formatCurrency(progress.bill.amount)}</Text>
      </Card>
    </PressableScale>
  );
});

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  text: { flex: 1, gap: 2 },
  name: { fontSize: 15, fontWeight: '600' },
  date: { fontSize: 12, fontWeight: '500' },
  amount: { fontSize: 15, fontWeight: '700' },
});
