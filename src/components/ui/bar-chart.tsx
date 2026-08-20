import { StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export interface BarChartDatum {
  label: string;
  value: number;
}

export interface BarChartProps {
  data: BarChartDatum[];
  /** Height available for the tallest bar, in px. */
  height?: number;
  testID?: string;
}

/** Simple vertical bar chart built from plain Views — no charting dependency. */
export function BarChart({ data, height = 120, testID }: BarChartProps) {
  const theme = useTheme();
  const maxValue = Math.max(...data.map((item) => item.value), 0);

  return (
    <View testID={testID} style={styles.container}>
      {data.map((item, index) => {
        const percent = maxValue === 0 ? 0 : Math.round((item.value / maxValue) * 100);
        return (
          <View key={`${item.label}-${index}`} style={styles.column}>
            <View style={[styles.track, { height }]}>
              <View
                testID={testID ? `${testID}-bar-${index}` : undefined}
                style={[styles.bar, { height: `${percent}%`, backgroundColor: theme.primary }]}
              />
            </View>
            <Text style={[styles.label, { color: theme.textSecondary }]}>{item.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  column: { flex: 1, alignItems: 'center', gap: Spacing.one },
  track: { width: '60%', justifyContent: 'flex-end' },
  bar: { width: '100%', borderTopLeftRadius: Radius.sm, borderTopRightRadius: Radius.sm },
  label: { fontSize: 11, fontWeight: '500' },
});
