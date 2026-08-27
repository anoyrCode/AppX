import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ProgressTone = 'safe' | 'warning' | 'over';

export interface ProgressBarProps {
  /** 0–100. Values outside the range are clamped so the fill stays in its track. */
  percent: number;
  tone?: ProgressTone;
  /**
   * Overrides the tone's colour. For bars that stand for something with its own
   * identity — a spending category — where the tone scale says nothing.
   */
  color?: string;
  /**
   * Set when the bar sits on the brand-green hero card. The default green fill
   * would be invisible against it, so the palette switches to white-on-green.
   */
  onPrimary?: boolean;
  testID?: string;
}

export function ProgressBar({
  percent,
  tone = 'safe',
  color,
  onPrimary = false,
  testID,
}: ProgressBarProps) {
  const theme = useTheme();
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));

  const toneColor = onPrimary
    ? { safe: '#FFFFFF', warning: '#FFD166', over: '#FF8A8A' }[tone]
    : { safe: theme.primary, warning: '#F59E0B', over: theme.expense }[tone];
  const fillColor = color ?? toneColor;

  const trackColor = onPrimary ? 'rgba(255, 255, 255, 0.25)' : theme.surfaceMuted;

  // The fill grows into place instead of snapping, so a figure that updates
  // (spending against a budget, saving towards a goal) reads as movement
  // rather than a redraw.
  const progress = useSharedValue(clamped);
  useEffect(() => {
    progress.value = withTiming(clamped, { duration: 450, easing: Easing.out(Easing.cubic) });
  }, [clamped, progress]);

  const animatedFill = useAnimatedStyle(() => ({ width: `${progress.value}%` }));

  return (
    <View
      testID={testID}
      accessibilityRole="progressbar"
      accessibilityValue={{ now: Math.round(percent), min: 0, max: 100 }}
      style={[styles.track, { backgroundColor: trackColor }]}>
      <Animated.View
        testID={testID ? `${testID}-fill` : undefined}
        style={[styles.fill, { backgroundColor: fillColor }, animatedFill]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 8, borderRadius: Radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: Radius.pill },
});
