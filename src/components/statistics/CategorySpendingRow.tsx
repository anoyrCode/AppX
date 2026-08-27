import { StyleSheet, Text, View } from 'react-native';

import { ProgressBar } from '@/components/ui/progress-bar';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/lib/formatCurrency';

export interface CategorySpendingRowProps {
  name: string;
  color: string;
  amount: number;
  percent: number;
}

export function CategorySpendingRow({ name, color, amount, percent }: CategorySpendingRowProps) {
  const theme = useTheme();

  return (
    <View style={styles.row}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={[styles.dot, { backgroundColor: color }]} />
          <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
            {name}
          </Text>
        </View>
        <Text style={[styles.percent, { color: theme.textSecondary }]}>{percent}%</Text>
      </View>
      {/* The bar carries the category's own colour, matching its dot — a row of
          identically-green bars made the colour coding meaningless. */}
      <ProgressBar percent={percent} color={color} />
      <Text style={[styles.amount, { color: theme.textSecondary }]}>{formatCurrency(amount)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: Spacing.one },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flex: 1 },
  dot: { width: 10, height: 10, borderRadius: Radius.pill },
  name: { fontSize: 14, fontWeight: '600', flexShrink: 1 },
  percent: { fontSize: 13, fontWeight: '600' },
  amount: { fontSize: 12 },
});
