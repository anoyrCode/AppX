import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { BudgetListItem } from '@/components/budget/BudgetListItem';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useBudgets } from '@/features/budget/useBudgets';
import { useCategories } from '@/features/category/useCategories';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/lib/formatCurrency';
import { formatMonthKey, monthKey, shiftMonthKey } from '@/lib/month';
import type { BudgetProgress } from '@/features/budget/calculateBudgetProgress';

export default function BudgetScreen() {
  const theme = useTheme();
  const [month, setMonth] = useState(() => monthKey(new Date()));
  const { progress, loading, totalBudget, totalSpent, totalRemaining } = useBudgets(month);
  const { categories } = useCategories();

  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories]
  );

  const overallPercent = totalBudget === 0 ? 0 : Math.round((totalSpent / totalBudget) * 100);
  const overallTone = overallPercent > 100 ? 'over' : overallPercent >= 80 ? 'warning' : 'safe';

  const handlePress = (item: BudgetProgress) => {
    router.push({ pathname: '/budget/[id]', params: { id: item.budget.id, month } });
  };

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
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <Card style={styles.totalCard}>
            <Text style={[styles.totalLabel, { color: theme.textSecondary }]}>Total Budget</Text>
            <Text style={[styles.totalAmount, { color: theme.text }]}>
              {formatCurrency(totalBudget)}
            </Text>
            <ProgressBar percent={overallPercent} tone={overallTone} />
            <View style={styles.totalFooter}>
              <Text style={[styles.totalMeta, { color: theme.textSecondary }]}>
                Terpakai {formatCurrency(totalSpent)}
              </Text>
              <Text
                style={[
                  styles.totalMeta,
                  { color: totalRemaining < 0 ? theme.expense : theme.textSecondary },
                ]}>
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
          loading ? null : (
            <View style={styles.empty}>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>Belum ada budget</Text>
              <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
                Tetapkan limit per kategori untuk bulan ini.
              </Text>
            </View>
          )
        }
        ListFooterComponent={
          <Button
            testID="budget-add-button"
            label="+ Tambah Budget"
            variant="ghost"
            onPress={() => router.push({ pathname: '/budget/new', params: { month } })}
            style={styles.addButton}
          />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: Spacing.three,
  },
  monthButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: { fontSize: 15, fontWeight: '600' },
  listContent: { gap: Spacing.two, paddingBottom: BottomTabInset + Spacing.four },
  totalCard: { gap: Spacing.two, marginBottom: Spacing.one },
  totalLabel: { fontSize: 13, fontWeight: '500' },
  totalAmount: { fontSize: 26, fontWeight: '700', letterSpacing: -0.6 },
  totalFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  totalMeta: { fontSize: 12, fontWeight: '500' },
  empty: { alignItems: 'center', gap: Spacing.one, paddingVertical: Spacing.five },
  emptyTitle: { fontSize: 16, fontWeight: '600' },
  emptyBody: { fontSize: 13, textAlign: 'center', maxWidth: 260, lineHeight: 19 },
  addButton: { marginTop: Spacing.two },
});
