import { StyleSheet, View } from 'react-native';

import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ProgressTone = 'safe' | 'warning' | 'over';

export interface ProgressBarProps {
  /** 0–100. Values outside the range are clamped so the fill stays in its track. */
  percent: number;
  tone?: ProgressTone;
  testID?: string;
}

export function ProgressBar({ percent, tone = 'safe', testID }: ProgressBarProps) {
  const theme = useTheme();
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));

  const fillColor = {
    safe: theme.primary,
    warning: '#F59E0B',
    over: theme.expense,
  }[tone];

  return (
    <View
      testID={testID}
      accessibilityRole="progressbar"
      accessibilityValue={{ now: Math.round(percent), min: 0, max: 100 }}
      style={[styles.track, { backgroundColor: theme.surfaceMuted }]}>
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
