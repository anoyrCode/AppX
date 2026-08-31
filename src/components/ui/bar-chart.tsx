import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { withAlpha } from '@/features/category/categoryOptions';

export interface BarChartDatum {
  label: string;
  value: number;
}

export interface BarChartProps {
  data: BarChartDatum[];
  /** Height available for the tallest bar, in px. */
  height?: number;
  /** Formats the figure shown when a bar is tapped. */
  formatValue?: (value: number) => string;
  /** Shown in place of the bars when every value is zero. */
  emptyLabel?: string;
  testID?: string;
}

interface BarProps {
  percent: number;
  height: number;
  color: string;
  delay: number;
  testID?: string;
}

/**
 * One column's fill. Its own component so each bar can hold its own animation.
 *
 * The bar's real height is a plain style; the growth is a scaleY anchored to
 * the bottom. Scaling is cheaper than animating a percentage height, and it
 * leaves the settled height readable rather than buried in animation state.
 */
function Bar({ percent, height, color, delay, testID }: BarProps) {
  const grown = useSharedValue(0);

  useEffect(() => {
    grown.value = withDelay(delay, withTiming(1, { duration: 500, easing: Easing.out(Easing.cubic) }));
  }, [grown, delay, percent]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: grown.value }],
  }));

  return (
    <View style={[styles.track, { height }]}>
      <Animated.View
        testID={testID}
        style={[styles.bar, { height: `${percent}%`, backgroundColor: color }, animatedStyle]}
      />
    </View>
  );
}

/**
 * Vertical bars built from plain Views — no charting dependency.
 *
 * The bars rise in sequence rather than appearing at full height, which reads
 * as the chart being drawn instead of redrawn. The tallest is picked out in
 * full colour so the peak is findable at a glance, and tapping a column shows
 * the figure behind it — otherwise the chart only conveys relative shape and
 * the numbers live nowhere.
 */
export function BarChart({
  data,
  height = 120,
  formatValue,
  emptyLabel,
  testID,
}: BarChartProps) {
  const theme = useTheme();
  const [selected, setSelected] = useState<number | null>(null);
  // Statistics reuses one BarChart across period tabs (Week/Month/Year), each
  // with a different bar count — Week always has 7, most months have 4-5. A
  // selection from a longer data set would otherwise point past the end of a
  // shorter one. Deriving the safe value on every render (rather than an
  // effect reacting to a data change) means there is no render in between
  // where a stale index could be read.
  const effectiveSelected = selected !== null && selected < data.length ? selected : null;

  const maxValue = Math.max(...data.map((item) => item.value), 0);

  if (data.length > 0 && maxValue === 0 && emptyLabel) {
    return (
      <View testID={testID} style={[styles.empty, { height }]}>
        <Text style={[styles.emptyLabel, { color: theme.textSecondary }]}>{emptyLabel}</Text>
      </View>
    );
  }

  return (
    <View testID={testID}>
      <View style={styles.readout}>
        {effectiveSelected !== null && formatValue && (
          <Text style={[styles.readoutValue, { color: theme.text }]}>
            {formatValue(data[effectiveSelected].value)}
          </Text>
        )}
      </View>

      <View style={styles.container}>
        {data.map((item, index) => {
          const percent = maxValue === 0 ? 0 : Math.round((item.value / maxValue) * 100);
          const isPeak = item.value === maxValue && maxValue > 0;
          const isSelected = effectiveSelected === index;
          // Everything but the peak sits back a little, so the tallest column
          // is the one the eye lands on first.
          const color = isPeak || isSelected ? theme.primary : withAlpha(theme.primary, 0.35);

          return (
            <Pressable
              key={`${item.label}-${index}`}
              testID={testID ? `${testID}-column-${index}` : undefined}
              accessibilityRole="button"
              accessibilityLabel={`${item.label}: ${item.value}`}
              onPress={() => setSelected((current) => (current === index ? null : index))}
              style={styles.column}>
              <Bar
                testID={testID ? `${testID}-bar-${index}` : undefined}
                percent={percent}
                height={height}
                color={color}
                delay={index * 60}
              />
              <Text
                style={[
                  styles.label,
                  { color: isSelected ? theme.primary : theme.textSecondary },
                  isSelected && styles.labelSelected,
                ]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  column: { flex: 1, alignItems: 'center', gap: Spacing.one },
  track: { width: '60%', justifyContent: 'flex-end' },
  bar: {
    width: '100%',
    borderTopLeftRadius: Radius.sm,
    borderTopRightRadius: Radius.sm,
    // Anchors the grow animation to the baseline instead of the bar's middle.
    transformOrigin: 'bottom',
  },
  label: { fontSize: 11, fontWeight: '500' },
  labelSelected: { fontWeight: '700' },
  readout: { height: 20, alignItems: 'center', justifyContent: 'center' },
  readoutValue: { fontSize: 13, fontWeight: '700' },
  empty: { alignItems: 'center', justifyContent: 'center' },
  emptyLabel: { fontSize: 13 },
});
