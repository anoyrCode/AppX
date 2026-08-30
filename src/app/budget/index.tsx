import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { ListState } from '@/components/ui/list-state';
import { BudgetListItem } from '@/components/budget/BudgetListItem';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Spacing } from '@/constants/theme';
import { useBudgets } from '@/features/budget/useBudgets';
import { useCategories } from '@/features/category/useCategories';
import { useTabBarHeight } from '@/hooks/use-tab-bar-height';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/lib/formatCurrency';
import { formatMonthKey, monthKey, shiftMonthKey } from '@/lib/month';
import type { BudgetProgress } from '@/features/budget/calculateBudgetProgress';

export default function BudgetScreen() {
  const theme = useTheme();
  const tabBarHeight = useTabBarHeight();
  const [month, setMonth] = useState(() => monthKey(new Date()));
  const { progress, loading, totalBudget, totalSpent, totalRemaining } = useBudgets(month);
  const { categories } = useCategories();

  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories]
  );

  const overallPercent = totalBudget === 0 ? 0 : Math.round((totalSpent / totalBudget) * 100);
  const overallTone = overallPercent > 100 ? 'over' : overallPercent >= 80 ? 'warning' : 'safe';

  const handlePress = useCallback(
    (item: BudgetProgress) => {
      router.push({ pathname: '/budget/[id]', params: { id: item.budget.id, month } });
    },
    [month]
  );

  return (
    <Screen>
      <ScreenHeader
        title="Budget"
        subtitle="Limit pengeluaran per kategori"
        onBack={() => router.back()}
      />

      <View style={styles.monthRow}>
        <Pressable
          testID="budget-previous-month"
          accessibilityRole="button"
          accessibilityLabel="Bulan sebelumnya"
          onPress={() => setMonth((current) => shiftMonthKey(current, -1))}
          style={[styles.monthButton, { backgroundColor: theme.surfaceMuted }]}>
          <Ionicons name="chevron-back" size={18} color={theme.text} />
        </Pressable>
        <Text style={[styles.monthLabel, { color: theme.text }]}>{formatMonthKey(month)}</Text>
        <Pressable
          testID="budget-next-month"
          accessibilityRole="button"
          accessibilityLabel="Bulan berikutnya"
          onPress={() => setMonth((current) => shiftMonthKey(current, 1))}
          style={[styles.monthButton, { backgroundColor: theme.surfaceMuted }]}>
          <Ionicons name="chevron-forward" size={18} color={theme.text} />
        </Pressable>
      </View>

      <FlatList
        data={progress}
        keyExtractor={(item) => item.budget.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.listContent, { paddingBottom: tabBarHeight + Spacing.four }]}
        // Green hero card, matching mockup layar 17.
        ListHeaderComponent={
          <Card style={[styles.totalCard, { backgroundColor: theme.primary }]}>
            <Text style={styles.totalLabel}>Total Budget</Text>
            <Text style={styles.totalAmount}>{formatCurrency(totalBudget)}</Text>
            <ProgressBar percent={overallPercent} tone={overallTone} onPrimary />
            <View style={styles.totalFooter}>
              <Text style={styles.totalMeta}>Terpakai {formatCurrency(totalSpent)}</Text>
              <Text style={styles.totalMeta}>
                {totalRemaining < 0
                  ? `Lewat ${formatCurrency(Math.abs(totalRemaining))}`
                  : `Sisa ${formatCurrency(totalRemaining)}`}
              </Text>
            </View>
          </Card>
        }
        renderItem={({ item }) => {
          const category = categoryById.get(item.budget.categoryId);
          return (
            <BudgetListItem
              progress={item}
              categoryName={category?.name ?? 'Kategori terhapus'}
              categoryColor={category?.color ?? theme.textSecondary}
              categoryIcon={category?.icon ?? 'ellipsis-horizontal'}
              onPress={handlePress}
            />
          );
        }}
        ListEmptyComponent={
          <ListState
            loading={loading}
            icon="pie-chart-outline"
            title="Belum ada budget"
            body="Tetapkan limit pengeluaran per kategori untuk bulan ini."
            actionLabel="+ Tambah Budget"
            onAction={() => router.push({ pathname: '/budget/new', params: { month } })}
          />
        }
        ListFooterComponent={
          // The empty state already offers this action, so avoid showing it twice.
          progress.length === 0 ? null : (
            <Button
              testID="budget-add-button"
              label="+ Tambah Budget"
              variant="ghost"
              onPress={() => router.push({ pathname: '/budget/new', params: { month } })}
              style={styles.addButton}
            />
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: Spacing.three,
    paddingBottom: Spacing.three,
  },
  monthButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: { fontSize: 15, fontWeight: '600', minWidth: 130, textAlign: 'center' },
  listContent: { gap: Spacing.two },
  totalCard: { gap: Spacing.two, marginBottom: Spacing.one, paddingVertical: Spacing.four },
  totalLabel: { color: '#FFFFFFCC', fontSize: 13, fontWeight: '500' },
  totalAmount: { color: '#FFFFFF', fontSize: 28, fontWeight: '700', letterSpacing: -0.6 },
  totalFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  totalMeta: { color: '#FFFFFFDD', fontSize: 12, fontWeight: '500' },
  addButton: { marginTop: Spacing.two },
});
