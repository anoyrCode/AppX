import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CategoryLegend } from '@/components/reports/CategoryLegend';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DonutChart } from '@/components/ui/donut-chart';
import { ListState } from '@/components/ui/list-state';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Spacing } from '@/constants/theme';
import { useCategories } from '@/features/category/useCategories';
import type { ReportPeriod } from '@/features/reports/calculateReportData';
import { generateReportPdf } from '@/features/reports/generateReportPdf';
import { useReportData } from '@/features/reports/useReportData';
import { useTabBarHeight } from '@/hooks/use-tab-bar-height';
import { useTheme } from '@/hooks/use-theme';
import { addMonths } from '@/lib/formatDate';
import { formatCurrency } from '@/lib/formatCurrency';

const PERIOD_OPTIONS: { value: ReportPeriod; label: string }[] = [
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
];

function shiftReportDate(period: ReportPeriod, date: Date, delta: number): Date {
  // Anchor to day 1 before month arithmetic — Date.setMonth silently
  // overflows into the next month when the current day-of-month doesn't
  // exist there (e.g. Oct 31 - 1 month). Both periods here discard the day
  // downstream (calculateReportData's periodRange truncates to the 1st /
  // to the year), so anchoring changes nothing about what gets computed.
  const anchored = new Date(date.getFullYear(), date.getMonth(), 1);
  if (period === 'year') {
    return addMonths(anchored, delta * 12);
  }
  return addMonths(anchored, delta);
}

export default function ReportsScreen() {
  const theme = useTheme();
  const tabBarHeight = useTabBarHeight();
  const [period, setPeriod] = useState<ReportPeriod>('month');
  const [referenceDate, setReferenceDate] = useState(() => new Date());
  const [exporting, setExporting] = useState(false);
  const { data, loading } = useReportData(period, referenceDate);
  const { categories, loading: categoriesLoading } = useCategories();

  const categoryById = useMemo(
    () =>
      new Map(categories.map((category) => [category.id, { name: category.name, color: category.color }])),
    [categories]
  );

  const handlePeriodChange = (nextPeriod: ReportPeriod) => {
    setPeriod(nextPeriod);
    setReferenceDate(new Date());
  };

  const isLoading = loading || categoriesLoading || data === null;
  const isEmpty = !isLoading && data.income === 0 && data.expense === 0;

  const handleExport = async () => {
    if (!data) {
      return;
    }
    setExporting(true);
    try {
      await generateReportPdf(data, data.periodLabel, categoryById);
    } catch {
      Alert.alert('Gagal export PDF', 'Terjadi kesalahan saat membuat laporan PDF. Coba lagi.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <Screen>
      <ScreenHeader
        title="Reports"
        subtitle="Laporan bulanan keuangan"
        onBack={() => router.back()}
      />

      <SegmentedControl options={PERIOD_OPTIONS} value={period} onChange={handlePeriodChange} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + Spacing.four }]}>
        <View style={styles.navRow}>
          <Pressable
            testID="reports-previous-period"
            accessibilityRole="button"
            accessibilityLabel="Periode sebelumnya"
            onPress={() => setReferenceDate((current) => shiftReportDate(period, current, -1))}
            style={[styles.navButton, { backgroundColor: theme.surfaceMuted }]}>
            <Ionicons name="chevron-back" size={18} color={theme.text} />
          </Pressable>
          <Text style={[styles.navLabel, { color: theme.text }]}>{data?.periodLabel ?? ''}</Text>
          <Pressable
            testID="reports-next-period"
            accessibilityRole="button"
            accessibilityLabel="Periode berikutnya"
            onPress={() => setReferenceDate((current) => shiftReportDate(period, current, 1))}
            style={[styles.navButton, { backgroundColor: theme.surfaceMuted }]}>
            <Ionicons name="chevron-forward" size={18} color={theme.text} />
          </Pressable>
        </View>

        {isLoading || isEmpty || !data ? (
          <ListState
            loading={isLoading}
            icon="document-text-outline"
            title="Belum ada data"
            body="Belum ada transaksi tercatat pada periode ini."
          />
        ) : (
          <>
            <Card style={styles.summaryCard}>
              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Income</Text>
                  <Text style={[styles.statValue, { color: theme.text }]}>{formatCurrency(data.income)}</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Expense</Text>
                  <Text style={[styles.statValue, { color: theme.text }]}>{formatCurrency(data.expense)}</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Saving</Text>
                  <Text style={[styles.statValue, { color: theme.text }]}>{formatCurrency(data.saving)}</Text>
                </View>
              </View>
            </Card>

            <Card style={styles.categoryCard}>
              <Text style={[styles.categoryTitle, { color: theme.text }]}>Expense by Category</Text>
              {data.categorySpending.length === 0 ? (
                // An income-only period (income > 0, expense === 0) doesn't
                // trip `isEmpty` above, but categorySpending is still empty —
                // guard DonutChart from an empty data array the same way
                // Statistics guards its category list for the same case.
                <Text style={[styles.categoryEmpty, { color: theme.textSecondary }]}>
                  Belum ada pengeluaran pada periode ini.
                </Text>
              ) : (
                // Ring on the left, key on the right, as in the mockup. Stacked,
                // the card ran the height of the screen for a handful of rows.
                <View style={styles.chartRow}>
                  <DonutChart
                    testID="reports-chart"
                    centerLabel="Total"
                    centerValue={formatCurrency(data.expense)}
                    data={data.categorySpending.map((entry) => {
                      const category = categoryById.get(entry.categoryId);
                      return {
                        label: category?.name ?? 'Kategori terhapus',
                        value: entry.amount,
                        color: category?.color ?? theme.textSecondary,
                      };
                    })}
                  />
                  <CategoryLegend
                    entries={data.categorySpending.map((entry) => {
                      const category = categoryById.get(entry.categoryId);
                      return {
                        name: category?.name ?? 'Kategori terhapus',
                        color: category?.color ?? theme.textSecondary,
                        amount: entry.amount,
                        percent: entry.percent,
                      };
                    })}
                  />
                </View>
              )}
            </Card>

            <Button
              testID="reports-export-pdf"
              label={exporting ? 'Membuat PDF...' : 'Export PDF'}
              onPress={handleExport}
              disabled={exporting}
            />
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
  summaryCard: { gap: Spacing.three },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  statItem: { gap: Spacing.one },
  statLabel: { fontSize: 12, fontWeight: '500' },
  statValue: { fontSize: 15, fontWeight: '700' },
  categoryCard: { gap: Spacing.three },
  categoryTitle: { fontSize: 15, fontWeight: '600' },
  chartRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  categoryEmpty: { fontSize: 13 },
});

