import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CategorySpendingRow } from '@/components/statistics/CategorySpendingRow';
import { BarChart } from '@/components/ui/bar-chart';
import { Card } from '@/components/ui/card';
import { ListState } from '@/components/ui/list-state';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Spacing } from '@/constants/theme';
import { useCategories } from '@/features/category/useCategories';
import { useStatistics } from '@/features/statistics/useStatistics';
import { useTabBarHeight } from '@/hooks/use-tab-bar-height';
import { useTheme } from '@/hooks/use-theme';
import { addDays, addMonths } from '@/lib/formatDate';
import { formatCurrency } from '@/lib/formatCurrency';
import type { StatisticsPeriod } from '@/features/statistics/calculateStatistics';

const PERIOD_OPTIONS: { value: StatisticsPeriod; label: string }[] = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
];

function shiftReferenceDate(period: StatisticsPeriod, date: Date, delta: number): Date {
  if (period === 'week') {
    return addDays(date, delta * 7);
  }
  // Month/year periods ignore day-of-month downstream (calculateStatistics'
  // periodRange truncates to the 1st), but addMonths' underlying
  // Date.setMonth silently overflows into the following month when the
  // current day-of-month doesn't exist in the target month (e.g. Oct 31 - 1
  // month lands on Oct 1, not Sep 1). Anchor to day 1 first so the month
  // arithmetic can't overflow.
  const anchored = new Date(date.getFullYear(), date.getMonth(), 1);
  if (period === 'year') {
    return addMonths(anchored, delta * 12);
  }
  return addMonths(anchored, delta);
}

export default function StatisticsScreen() {
  const theme = useTheme();
  const tabBarHeight = useTabBarHeight();
  const [period, setPeriod] = useState<StatisticsPeriod>('month');
  const [referenceDate, setReferenceDate] = useState(() => new Date());
  const { data, loading } = useStatistics(period, referenceDate);
  const { categories, loading: categoriesLoading } = useCategories();

  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories]
  );

  const handlePeriodChange = (nextPeriod: StatisticsPeriod) => {
    setPeriod(nextPeriod);
    setReferenceDate(new Date());
  };

  const isLoading = loading || categoriesLoading || data === null;
  const isEmpty = !isLoading && data !== null && data.income === 0 && data.expense === 0;

  return (
    <Screen>
      <ScreenHeader title="Statistics" subtitle="Pola pemasukan dan pengeluaran" />

      <SegmentedControl options={PERIOD_OPTIONS} value={period} onChange={handlePeriodChange} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + Spacing.four }]}>
        <View style={styles.navRow}>
          <Pressable
            testID="statistics-previous-period"
            accessibilityRole="button"
            accessibilityLabel="Periode sebelumnya"
            onPress={() => setReferenceDate((current) => shiftReferenceDate(period, current, -1))}
            style={[styles.navButton, { backgroundColor: theme.surfaceMuted }]}>
            <Ionicons name="chevron-back" size={18} color={theme.text} />
          </Pressable>
          <Text style={[styles.navLabel, { color: theme.text }]}>{data?.periodLabel ?? ''}</Text>
          <Pressable
            testID="statistics-next-period"
            accessibilityRole="button"
            accessibilityLabel="Periode berikutnya"
            onPress={() => setReferenceDate((current) => shiftReferenceDate(period, current, 1))}
            style={[styles.navButton, { backgroundColor: theme.surfaceMuted }]}>
            <Ionicons name="chevron-forward" size={18} color={theme.text} />
          </Pressable>
        </View>

        {isLoading || isEmpty || !data ? (
          <ListState
            loading={isLoading}
            icon="stats-chart-outline"
            title="Belum ada data"
            body="Belum ada transaksi tercatat pada periode ini."
          />
        ) : (
          <>
            <Card style={styles.summaryCard}>
              <View style={styles.legendRow}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: theme.income }]} />
                  <View>
                    <Text style={[styles.legendLabel, { color: theme.textSecondary }]}>Income</Text>
                    <Text style={[styles.legendValue, { color: theme.text }]}>
                      {formatCurrency(data?.income ?? 0)}
                    </Text>
                  </View>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: theme.expense }]} />
                  <View>
                    <Text style={[styles.legendLabel, { color: theme.textSecondary }]}>Expense</Text>
                    <Text style={[styles.legendValue, { color: theme.text }]}>
                      {formatCurrency(data?.expense ?? 0)}
                    </Text>
                  </View>
                </View>
              </View>
              <BarChart
                testID="statistics-chart"
                formatValue={formatCurrency}
                emptyLabel="Belum ada pengeluaran pada periode ini."
                data={(data?.buckets ?? []).map((bucket) => ({ label: bucket.label, value: bucket.expense }))}
              />
            </Card>

            <Card style={styles.categoryCard}>
              <View style={styles.categoryHeader}>
                <Text style={[styles.categoryTitle, { color: theme.text }]}>Category Spending</Text>
                <Text style={[styles.categoryTotal, { color: theme.textSecondary }]}>
                  {formatCurrency(data?.expense ?? 0)}
                </Text>
              </View>
              {(data?.categorySpending.length ?? 0) === 0 ? (
                <Text style={[styles.categoryEmpty, { color: theme.textSecondary }]}>
                  Belum ada pengeluaran pada periode ini.
                </Text>
              ) : (
                <View style={styles.categoryList}>
                  {data.categorySpending.map((entry) => {
                    const category = categoryById.get(entry.categoryId);
                    return (
                      <CategorySpendingRow
                        key={entry.categoryId}
                        name={category?.name ?? 'Kategori terhapus'}
                        color={category?.color ?? theme.textSecondary}
                        amount={entry.amount}
                        percent={entry.percent}
                      />
                    );
                  })}
                </View>
              )}
            </Card>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: Spacing.three },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: Spacing.three,
    paddingBottom: Spacing.two,
  },
  navButton: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  navLabel: { fontSize: 14, fontWeight: '600', minWidth: 150, textAlign: 'center' },
  summaryCard: { gap: Spacing.four },
  legendRow: { flexDirection: 'row', gap: Spacing.five },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { fontSize: 12, fontWeight: '500' },
  legendValue: { fontSize: 15, fontWeight: '700' },
  categoryCard: { gap: Spacing.three },
  categoryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  categoryTitle: { fontSize: 15, fontWeight: '600' },
  categoryTotal: { fontSize: 13, fontWeight: '600' },
  categoryList: { gap: Spacing.three },
  categoryEmpty: { fontSize: 13 },
});
