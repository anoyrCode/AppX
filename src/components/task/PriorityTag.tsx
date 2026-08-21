import { StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { withAlpha } from '@/features/category/categoryOptions';
import { useTheme } from '@/hooks/use-theme';
import type { TaskPriority } from '@/features/task/taskRepository';

export interface PriorityTagProps {
  priority: TaskPriority;
}

const LABELS: Record<TaskPriority, string> = { high: 'High', medium: 'Medium', low: 'Low' };

/** Small colored pill for a task's priority — the only place this codebase needs one so far. */
export function PriorityTag({ priority }: PriorityTagProps) {
  const theme = useTheme();
  // Amber has no home in the shared theme tokens yet (ProgressBar hardcodes
  // the same value for its 'warning' tone) — reused here rather than
  // inventing a second amber for the same "medium" meaning.
  const color = { high: theme.expense, medium: '#F59E0B', low: theme.textSecondary }[priority];

  return (
    <View style={[styles.container, { backgroundColor: withAlpha(color, 0.14) }]}>
      <Text style={[styles.label, { color }]}>{LABELS[priority]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.two,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    alignSelf: 'flex-start',
  },
  label: { fontSize: 11, fontWeight: '700' },
});
