import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { PressableScale } from '@/components/ui/pressable-scale';
import { IconBadge } from '@/components/ui/icon-badge';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Spacing } from '@/constants/theme';
import { withAlpha } from '@/features/category/categoryOptions';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/lib/formatCurrency';
import type { BudgetProgress } from '@/features/budget/calculateBudgetProgress';

export interface BudgetListItemProps {
  progress: BudgetProgress;
  categoryName: string;
  categoryColor: string;
  categoryIcon: string;
  onPress?: (progress: BudgetProgress) => void;
}

export const BudgetListItem = memo(function BudgetListItem({
  progress,
  categoryName,
  categoryColor,
  categoryIcon,
  onPress,
}: BudgetListItemProps) {
  const theme = useTheme();
  const isOver = progress.status === 'over';

  const remainderLabel = isOver
    ? `Lewat ${formatCurrency(Math.abs(progress.remaining))}`
    : `Sisa ${formatCurrency(progress.remaining)}`;

  const remainderColor = isOver
    ? theme.expense
    : progress.status === 'warning'
      ? '#F59E0B'
      : theme.textSecondary;

  return (
    <PressableScale
      testID={`budget-item-${progress.budget.id}`}
      accessibilityRole="button"
      onPress={() => onPress?.(progress)}>
      <Card style={styles.card}>
        <View style={styles.header}>
          <IconBadge
            name={categoryIcon as keyof typeof Ionicons.glyphMap}
            color={categoryColor}
            background={withAlpha(categoryColor, 0.14)}
            size={38}
          />
          <View style={styles.headerText}>
            <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
              {categoryName}
            </Text>
            <Text style={[styles.remainder, { color: remainderColor }]} numberOfLines={1}>
              {remainderLabel}
            </Text>
          </View>
          <View style={styles.headerRight}>
            <Text style={[styles.limit, { color: theme.text }]}>
              {formatCurrency(progress.budget.amount)}
            </Text>
            <Text style={[styles.percent, { color: theme.textSecondary }]}>
              {progress.percentUsed}%
            </Text>
          </View>
        </View>

        <ProgressBar percent={progress.percentUsed} tone={progress.status} />
      </Card>
    </PressableScale>
  );
});

const styles = StyleSheet.create({
  card: { gap: Spacing.two },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  headerText: { flex: 1, gap: 2 },
  headerRight: { alignItems: 'flex-end', gap: 2 },
  name: { fontSize: 15, fontWeight: '600' },
  remainder: { fontSize: 12, fontWeight: '500' },
  limit: { fontSize: 14, fontWeight: '700' },
  percent: { fontSize: 12 },
});
