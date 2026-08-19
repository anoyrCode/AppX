import { StyleSheet, Text } from 'react-native';

import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function StatisticsScreen() {
  const theme = useTheme();

  return (
    <Screen>
      <ScreenHeader title="Statistics" subtitle="Pola pemasukan dan pengeluaran" />
      <Card style={styles.card}>
        <Text style={[styles.placeholderTitle, { color: theme.text }]}>Segera hadir</Text>
        <Text style={[styles.placeholderBody, { color: theme.textSecondary }]}>
          Grafik per kategori dan periode muncul setelah ada data transaksi.
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.one },
  placeholderTitle: { fontSize: 16, fontWeight: '600' },
  placeholderBody: { fontSize: 13, lineHeight: 19 },
});
