import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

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
    <View style={styles.tile}>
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
    </View>
  );
}

/**
 * Holds a row of tiles in one card, divided by hairlines.
 *
 * The tiles used to be separate cards, each with its own shadow and a gap
 * between — three chunky blocks where the mockup reads as one band of figures.
 */
export function StatTileRow({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  const items = React.Children.toArray(children);

  return (
    <Card style={styles.row}>
      {items.map((child, index) => (
        <React.Fragment key={index}>
          {index > 0 && <View style={[styles.divider, { backgroundColor: theme.border }]} />}
          {child}
        </React.Fragment>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'stretch', paddingVertical: Spacing.three },
  divider: { width: StyleSheet.hairlineWidth, marginVertical: 2 },
  tile: { flex: 1, gap: 2, paddingHorizontal: Spacing.two, justifyContent: 'center' },
  label: { fontSize: 12, fontWeight: '500' },
  value: { fontSize: 15, fontWeight: '700' },
  caption: { fontSize: 11 },
});
