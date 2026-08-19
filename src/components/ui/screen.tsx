import { StyleSheet, type ViewProps } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ScreenProps = ViewProps & {
  /** Which insets to respect. Tab screens keep the bottom inset to the tab bar. */
  edges?: readonly Edge[];
  /** Set false for screens that own their own horizontal padding (e.g. full-bleed lists). */
  padded?: boolean;
};

/**
 * Page shell: paints the page background and keeps content clear of the status
 * bar. Every screen should sit inside one — without it content renders under
 * the system clock.
 */
export function Screen({ style, edges = ['top'], padded = true, ...rest }: ScreenProps) {
  const theme = useTheme();

  return (
    <SafeAreaView
      edges={edges}
      style={[
        styles.container,
        { backgroundColor: theme.background },
        padded && styles.padded,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  padded: { paddingHorizontal: Spacing.three },
});
