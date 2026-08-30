import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { PressableScale } from '@/components/ui/pressable-scale';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/lib/formatCurrency';
import { formatDate } from '@/lib/formatDate';
import type { GoalProgress } from '@/features/goal/calculateGoalProgress';

export interface GoalListItemProps {
  progress: GoalProgress;
  onPress?: (progress: GoalProgress) => void;
}

export const GoalListItem = memo(function GoalListItem({ progress, onPress }: GoalListItemProps) {
  const theme = useTheme();
  const achieved = progress.status === 'achieved';

  return (
    <PressableScale
      testID={`goal-item-${progress.goal.id}`}
      accessibilityRole="button"
      onPress={() => onPress?.(progress)}>
      <Card style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
            {progress.goal.name}
          </Text>
          {achieved && (
            <View style={[styles.badge, { backgroundColor: theme.primarySoft }]}>
              <Ionicons name="checkmark-circle" size={14} color={theme.primary} />
              <Text style={[styles.badgeLabel, { color: theme.primary }]}>Tercapai</Text>
            </View>
          )}
        </View>

        <Text style={[styles.saved, { color: theme.text }]}>{formatCurrency(progress.saved)}</Text>

        <View style={styles.metaRow}>
          <Text style={[styles.meta, { color: theme.textSecondary }]}>
            dari {formatCurrency(progress.goal.targetAmount)}
          </Text>
          <Text style={[styles.meta, { color: theme.textSecondary }]}>{progress.percentUsed}%</Text>
        </View>

        <ProgressBar percent={progress.percentUsed} tone="safe" />

        {progress.goal.targetDate && (
          <Text style={[styles.targetDate, { color: theme.textSecondary }]}>
            Target: {formatDate(progress.goal.targetDate)}
          </Text>
        )}
      </Card>
    </PressableScale>
  );
});

const styles = StyleSheet.create({
  card: { gap: Spacing.two },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  name: { flex: 1, fontSize: 14, fontWeight: '600' },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2,
    paddingHorizontal: Spacing.two,
    borderRadius: 999,
  },
  badgeLabel: { fontSize: 11, fontWeight: '700' },
  saved: { fontSize: 22, fontWeight: '700', letterSpacing: -0.4 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between' },
  meta: { fontSize: 12, fontWeight: '500' },
  targetDate: { fontSize: 12 },
});
