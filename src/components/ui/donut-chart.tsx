import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/hooks/use-theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export interface DonutChartDatum {
  label: string;
  value: number;
  color: string;
}

export interface DonutChartProps {
  data: DonutChartDatum[];
  /** Outer radius in px. */
  radius?: number;
  /** Ring thickness in px. */
  thickness?: number;
  /** Small caption above the figure in the hole, e.g. "Total". */
  centerLabel?: string;
  /** The figure itself, already formatted by the caller. */
  centerValue?: string;
  testID?: string;
}

interface ArcProps {
  datum: DonutChartDatum;
  /** Where this arc starts, as a fraction of the whole ring. */
  offset: number;
  /** How much of the ring this arc covers. */
  fraction: number;
  circumference: number;
  radius: number;
  thickness: number;
  size: number;
  delay: number;
  testID?: string;
}

/**
 * One segment, drawn as a stroked circle whose dash pattern exposes only its
 * own slice. Sweeping the dash length from zero is what makes the ring draw
 * itself on first paint.
 */
function Arc({
  datum,
  offset,
  fraction,
  circumference,
  radius,
  thickness,
  size,
  delay,
  testID,
}: ArcProps) {
  const sweep = useSharedValue(0);

  useEffect(() => {
    sweep.value = withTiming(1, { duration: 650 + delay, easing: Easing.out(Easing.cubic) });
  }, [sweep, delay, fraction]);

  // A hairline gap keeps neighbouring colours from bleeding into each other.
  const gap = fraction < 0.02 ? 0 : circumference * 0.004;

  const animatedProps = useAnimatedProps(() => {
    const length = Math.max(0, fraction * circumference * sweep.value - gap);
    return {
      strokeDasharray: [length, circumference - length],
      strokeDashoffset: -(offset * circumference),
    };
  });

  return (
    <AnimatedCircle
      testID={testID}
      cx={size / 2}
      cy={size / 2}
      r={radius}
      stroke={datum.color}
      strokeWidth={thickness}
      strokeLinecap="butt"
      fill="none"
      animatedProps={animatedProps}
    />
  );
}

/**
 * Expense-by-category donut, drawn directly with SVG.
 *
 * Replaces a charting library's default rendering, which arrived with its own
 * look and left the middle of the ring empty. Drawing it here means the arcs
 * can sweep into place and the hole can carry the total, which is the number
 * people actually want when they glance at the chart.
 */
export function DonutChart({
  data,
  radius = 70,
  thickness = 22,
  centerLabel,
  centerValue,
  testID,
}: DonutChartProps) {
  const theme = useTheme();

  const size = radius * 2;
  // Strokes straddle the path, so the drawn circle sits half a thickness in.
  const strokeRadius = radius - thickness / 2;
  const circumference = 2 * Math.PI * strokeRadius;

  const segments = data.filter((datum) => datum.value > 0);
  const total = segments.reduce((sum, datum) => sum + datum.value, 0);

  let running = 0;
  const arcs = segments.map((datum, index) => {
    const fraction = total === 0 ? 0 : datum.value / total;
    const arc = { datum, fraction, offset: running, index };
    running += fraction;
    return arc;
  });

  return (
    <View testID={testID} style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        {/* -90° so the ring starts at twelve o'clock rather than three. */}
        <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={strokeRadius}
            stroke={theme.surfaceMuted}
            strokeWidth={thickness}
            fill="none"
          />
          {arcs.map((arc) => (
            <Arc
              key={`${arc.datum.label}-${arc.index}`}
              testID={testID ? `${testID}-arc-${arc.index}` : undefined}
              datum={arc.datum}
              offset={arc.offset}
              fraction={arc.fraction}
              circumference={circumference}
              radius={strokeRadius}
              thickness={thickness}
              size={size}
              delay={arc.index * 90}
            />
          ))}
        </G>
      </Svg>

      {(centerLabel || centerValue) && (
        <View style={styles.center} pointerEvents="none">
          {centerLabel && (
            <Text style={[styles.centerLabel, { color: theme.textSecondary }]}>{centerLabel}</Text>
          )}
          {centerValue && (
            <Text style={[styles.centerValue, { color: theme.text }]} numberOfLines={1}>
              {centerValue}
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center' },
  center: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerLabel: { fontSize: 11, fontWeight: '600', textTransform: 'uppercase' },
  centerValue: { fontSize: 16, fontWeight: '700', paddingHorizontal: 8 },
});
