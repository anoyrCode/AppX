import { router } from 'expo-router';
import { useCallback } from 'react';
import { FlatList, StyleSheet } from 'react-native';

import { GoalListItem } from '@/components/goal/GoalListItem';
import { Button } from '@/components/ui/button';
import { ListState } from '@/components/ui/list-state';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Spacing } from '@/constants/theme';
import { useGoals } from '@/features/goal/useGoals';
import { useTabBarHeight } from '@/hooks/use-tab-bar-height';
import type { GoalProgress } from '@/features/goal/calculateGoalProgress';

export default function GoalsScreen() {
  const tabBarHeight = useTabBarHeight();
  const { progress, loading } = useGoals();

  const handlePress = useCallback((item: GoalProgress) => {
    router.push({ pathname: '/goals/[id]', params: { id: item.goal.id } });
  }, []);

  return (
    <Screen>
      <ScreenHeader title="Goals" subtitle="Target tabungan kamu" onBack={() => router.back()} />

      <FlatList
        data={progress}
        keyExtractor={(item) => item.goal.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.listContent, { paddingBottom: tabBarHeight + Spacing.four }]}
        renderItem={({ item }) => <GoalListItem progress={item} onPress={handlePress} />}
        ListEmptyComponent={
          <ListState
            loading={loading}
            icon="flag-outline"
            title="Belum ada goal"
            body="Buat target tabungan pertamamu untuk mulai memantau progressnya."
            actionLabel="+ Tambah Goal"
            onAction={() => router.push('/goals/new')}
          />
        }
        ListFooterComponent={
          progress.length === 0 ? null : (
            <Button
              testID="goal-add-button"
              label="+ Tambah Goal"
              variant="ghost"
              onPress={() => router.push('/goals/new')}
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
  addButton: { marginTop: Spacing.two },
});
