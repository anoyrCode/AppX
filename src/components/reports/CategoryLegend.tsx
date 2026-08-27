import { StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/lib/formatCurrency';

export interface CategoryLegendEntry {
  name: string;
  color: string;
  amount: number;
  percent: number;
}

export interface CategoryLegendProps {
  entries: CategoryLegendEntry[];
}

/**
 * Compact key for the donut: a coloured marker, the category, and its share.
 *
 * Deliberately not CategorySpendingRow, which draws a full-width bar. That
 * bar earns its space on Statistics, where comparing categories against each
 * other is the point; here the ring already carries the comparison, and
 * repeating it underneath left the card tall and heavy — a single category
 * became one thick slab across the screen.
 */
export function CategoryLegend({ entries }: CategoryLegendProps) {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      {entries.map((entry, index) => (
        <View key={`${entry.name}-${index}`} style={styles.row}>
          <View
            testID={`legend-dot-${index}`}
            style={[styles.dot, { backgroundColor: entry.color }]}
          />
          <View style={styles.text}>
            <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
              {entry.name}
            </Text>
            <Text style={[styles.amount, { color: theme.textSecondary }]} numberOfLines={1}>
              {formatCurrency(entry.amount)}
            </Text>
          </View>
          <Text style={[styles.percent, { color: theme.text }]}>{entry.percent}%</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  dot: { width: 10, height: 10, borderRadius: Radius.pill },
  text: { flex: 1, gap: 1 },
  name: { fontSize: 13, fontWeight: '600' },
  amount: { fontSize: 11 },
  percent: { fontSize: 13, fontWeight: '700' },
});
