import { StyleSheet, View } from 'react-native';

import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ProgressTone = 'safe' | 'warning' | 'over';

export interface ProgressBarProps {
  /** 0–100. Values outside the range are clamped so the fill stays in its track. */
  percent: number;
  tone?: ProgressTone;
  /**
   * Set when the bar sits on the brand-green hero card. The default green fill
   * would be invisible against it, so the palette switches to white-on-green.
   */
  onPrimary?: boolean;
  testID?: string;
}

export function ProgressBar({ percent, tone = 'safe', onPrimary = false, testID }: ProgressBarProps) {
  const theme = useTheme();
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));

  const fillColor = onPrimary
    ? { safe: '#FFFFFF', warning: '#FFD166', over: '#FF8A8A' }[tone]
    : { safe: theme.primary, warning: '#F59E0B', over: theme.expense }[tone];

  const trackColor = onPrimary ? 'rgba(255, 255, 255, 0.25)' : theme.surfaceMuted;

  return (
    <View
      testID={testID}
      accessibilityRole="progressbar"
      accessibilityValue={{ now: Math.round(percent), min: 0, max: 100 }}
      style={[styles.track, { backgroundColor: trackColor }]}>
      <View
        testID={testID ? `${testID}-fill` : undefined}
        style={[styles.fill, { width: `${clamped}%`, backgroundColor: fillColor }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 8, borderRadius: Radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: Radius.pill },
});
