import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { SectionList, StyleSheet, Text } from 'react-native';

import { BillListItem } from '@/components/bill/BillListItem';
import { Button } from '@/components/ui/button';
import { ListState } from '@/components/ui/list-state';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Spacing } from '@/constants/theme';
import { groupBillsByMonth } from '@/features/bill/groupBillsByMonth';
import { useBills } from '@/features/bill/useBills';
import { useTabBarHeight } from '@/hooks/use-tab-bar-height';
import { useTheme } from '@/hooks/use-theme';
import type { BillProgress } from '@/features/bill/calculateBillStatus';

type FilterTab = 'upcoming' | 'recurring' | 'paid' | 'overdue';

const FILTER_OPTIONS: { value: FilterTab; label: string }[] = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'recurring', label: 'Recurring' },
  { value: 'paid', label: 'Paid' },
  { value: 'overdue', label: 'Overdue' },
];

export default function BillsScreen() {
  const theme = useTheme();
  const tabBarHeight = useTabBarHeight();
  const { progress, loading } = useBills();
  const [tab, setTab] = useState<FilterTab>('upcoming');

  const filtered = useMemo(
    () =>
      tab === 'recurring'
        ? progress.filter((item) => item.bill.recurrence !== 'once')
        : progress.filter((item) => item.status === tab),
    [progress, tab]
  );
  const sections = useMemo(() => groupBillsByMonth(filtered), [filtered]);

  const handlePress = useCallback((item: BillProgress) => {
    router.push({ pathname: '/bills/[id]', params: { id: item.bill.id } });
  }, []);

  return (
    <Screen>
      <ScreenHeader title="Bills" subtitle="Tagihan dan cicilan kamu" onBack={() => router.back()} />

      <SegmentedControl options={FILTER_OPTIONS} value={tab} onChange={setTab} />

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.bill.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.listContent, { paddingBottom: tabBarHeight + Spacing.four }]}
        renderItem={({ item }) => <BillListItem progress={item} onPress={handlePress} />}
        renderSectionHeader={({ section }) => (
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>{section.title}</Text>
        )}
        ListEmptyComponent={
          <ListState
            loading={loading}
            icon="receipt-outline"
            title="Belum ada tagihan"
            body="Catat tagihan pertamamu supaya tidak ada yang kelewat."
            actionLabel="+ Tambah Tagihan"
            onAction={() => router.push('/bills/new')}
          />
        }
        ListFooterComponent={
          filtered.length === 0 ? null : (
            <Button
              testID="bill-add-button"
              label="+ Tambah Tagihan"
              variant="ghost"
              onPress={() => router.push('/bills/new')}
              style={styles.addButton}
            />
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  listContent: { gap: Spacing.two, paddingTop: Spacing.three },
  sectionTitle: { fontSize: 13, fontWeight: '600', paddingVertical: Spacing.two },
  addButton: { marginTop: Spacing.two },
});
