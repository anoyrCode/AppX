import { StyleSheet, Text, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { PressableScale } from '@/components/ui/pressable-scale';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ButtonVariant = 'primary' | 'ghost' | 'danger';

export type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string;
  variant?: ButtonVariant;
  style?: StyleProp<ViewStyle>;
};

/**
 * Full-width action. `primary` is the solid green commit action, `ghost` the
 * quiet outlined "add another" action, `danger` the destructive one.
 */
export function Button({ label, variant = 'primary', style, ...rest }: ButtonProps) {
  const theme = useTheme();

  const container = {
    primary: { backgroundColor: theme.primary, borderColor: theme.primary },
    ghost: { backgroundColor: 'transparent', borderColor: theme.border },
    danger: { backgroundColor: 'transparent', borderColor: 'transparent' },
  }[variant];

  const labelColor = {
    primary: '#FFFFFF',
    ghost: theme.primary,
    danger: theme.expense,
  }[variant];

  return (
    <PressableScale
      accessibilityRole="button"
      style={[styles.container, container, style]}
      {...rest}>
      <Text style={[styles.label, { color: labelColor }]}>{label}</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 15, fontWeight: '600' },
});
