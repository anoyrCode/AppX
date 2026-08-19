import { StyleSheet, Text } from 'react-native';

import { Card } from '@/components/ui/card';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type StatTone = 'neutral' | 'income' | 'expense';

export interface StatTileProps {
  label: string;
  value: string;
  /** Small line under the value, e.g. a comparison against last month. */
  caption?: string;
  tone?: StatTone;
}

/** Compact labelled figure. Sits in a row with its siblings. */
export function StatTile({ label, value, caption, tone = 'neutral' }: StatTileProps) {
  const theme = useTheme();
  const valueColor = {
    neutral: theme.text,
    income: theme.income,
    expense: theme.expense,
  }[tone];

  return (
    <Card style={styles.card}>
      <Text style={[styles.label, { color: theme.textSecondary }]} numberOfLines={1}>
        {label}
      </Text>
      <Text style={[styles.value, { color: valueColor }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {caption && (
        <Text style={[styles.caption, { color: theme.textSecondary }]} numberOfLines={1}>
          {caption}
        </Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, gap: 2, paddingVertical: Spacing.three },
  label: { fontSize: 12, fontWeight: '500' },
  value: { fontSize: 16, fontWeight: '700' },
  caption: { fontSize: 11 },
});
