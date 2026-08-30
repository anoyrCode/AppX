import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { PressableScale } from '@/components/ui/pressable-scale';
import { PriorityTag } from '@/components/task/PriorityTag';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDate } from '@/lib/formatDate';
import type { TaskProgress } from '@/features/task/calculateTaskStatus';

export interface TaskListItemProps {
  progress: TaskProgress;
  onPress?: (progress: TaskProgress) => void;
}

export const TaskListItem = memo(function TaskListItem({ progress, onPress }: TaskListItemProps) {
  const theme = useTheme();
  const isOverdue = progress.status === 'overdue';
  const isCompleted = progress.status === 'completed';

  const dateColor = isOverdue ? theme.expense : theme.textSecondary;

  return (
    <PressableScale
      testID={`task-item-${progress.task.id}`}
      accessibilityRole="button"
      onPress={() => onPress?.(progress)}>
      <Card style={styles.card}>
        <View
          style={[
            styles.checkbox,
            {
              borderColor: isCompleted ? theme.primary : theme.border,
              backgroundColor: isCompleted ? theme.primary : 'transparent',
            },
          ]}>
          {isCompleted && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
        </View>
        <View style={styles.text}>
          <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
            {progress.task.title}
          </Text>
          <Text style={[styles.date, { color: dateColor }]}>{formatDate(progress.nextDueDate)}</Text>
        </View>
        <PriorityTag priority={progress.task.priority} />
      </Card>
    </PressableScale>
  );
});

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: Radius.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: 2 },
  title: { fontSize: 15, fontWeight: '600' },
  date: { fontSize: 12, fontWeight: '500' },
});
