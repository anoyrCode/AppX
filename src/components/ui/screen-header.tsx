import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  /** Renders a back chevron when provided. */
  onBack?: () => void;
  /** Trailing slot, e.g. a settings button. */
  right?: ReactNode;
}

export function ScreenHeader({ title, subtitle, onBack, right }: ScreenHeaderProps) {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      {onBack && (
        <Pressable
          testID="screen-header-back"
          accessibilityRole="button"
          accessibilityLabel="Kembali"
          onPress={onBack}
          style={[styles.backButton, { backgroundColor: theme.surfaceMuted }]}>
          <Ionicons name="chevron-back" size={20} color={theme.text} />
        </Pressable>
      )}

      <View style={styles.titleGroup}>
        <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
        {subtitle && <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{subtitle}</Text>}
      </View>

      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.three,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleGroup: { flex: 1, gap: 2 },
  title: { fontSize: 24, fontWeight: '700', letterSpacing: -0.4 },
  subtitle: { fontSize: 13, fontWeight: '400' },
});
