import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { SectionList, StyleSheet, Text } from 'react-native';

import { TaskListItem } from '@/components/task/TaskListItem';
import { Button } from '@/components/ui/button';
import { ListState } from '@/components/ui/list-state';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Spacing } from '@/constants/theme';
import { groupTasksByProximity } from '@/features/task/groupTasksByProximity';
import { useTasks } from '@/features/task/useTasks';
import { useTabBarHeight } from '@/hooks/use-tab-bar-height';
import { useTheme } from '@/hooks/use-theme';
import type { TaskProgress } from '@/features/task/calculateTaskStatus';

type FilterTab = 'all' | 'upcoming' | 'completed';

const FILTER_OPTIONS: { value: FilterTab; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'completed', label: 'Completed' },
];

export default function TasksScreen() {
  const theme = useTheme();
  const tabBarHeight = useTabBarHeight();
  const { progress, loading } = useTasks();
  const [tab, setTab] = useState<FilterTab>('all');

  const filtered = useMemo(() => {
    if (tab === 'all') {
      return progress;
    }
    if (tab === 'upcoming') {
      return progress.filter((item) => item.status === 'upcoming' || item.status === 'overdue');
    }
    return progress.filter((item) => item.status === 'completed');
  }, [progress, tab]);
  const sections = useMemo(() => groupTasksByProximity(filtered, new Date()), [filtered]);

  const handlePress = useCallback((item: TaskProgress) => {
    router.push({ pathname: '/tasks/[id]', params: { id: item.task.id } });
  }, []);

  return (
    <Screen>
      <ScreenHeader title="Tasks" subtitle="Tugas keuangan kamu" onBack={() => router.back()} />

      <SegmentedControl options={FILTER_OPTIONS} value={tab} onChange={setTab} />

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.task.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.listContent, { paddingBottom: tabBarHeight + Spacing.four }]}
        renderItem={({ item }) => <TaskListItem progress={item} onPress={handlePress} />}
        renderSectionHeader={({ section }) => (
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>{section.title}</Text>
        )}
        ListEmptyComponent={
          <ListState
            loading={loading}
            icon="checkbox-outline"
            title="Belum ada tugas"
            body="Catat tugas keuangan pertamamu supaya tidak ada yang kelewat."
            actionLabel="+ Tambah Tugas"
            onAction={() => router.push('/tasks/new')}
          />
        }
        ListFooterComponent={
          filtered.length === 0 ? null : (
            <Button
              testID="task-add-button"
              label="+ Tambah Tugas"
              variant="ghost"
              onPress={() => router.push('/tasks/new')}
              style={styles.addButton}
            />
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  listContent: { gap: Spacing.two },
  sectionTitle: { fontSize: 13, fontWeight: '700', marginTop: Spacing.three, marginBottom: Spacing.one },
  addButton: { marginTop: Spacing.two },
});
