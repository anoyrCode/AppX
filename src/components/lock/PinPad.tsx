import { Ionicons } from '@expo/vector-icons';
import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PressableScale } from '@/components/ui/pressable-scale';
import { Radius, Spacing } from '@/constants/theme';
import { PIN_LENGTH } from '@/features/security/pinFormat';
import { useTheme } from '@/hooks/use-theme';

export interface PinPadProps {
  title: string;
  subtitle?: string;
  error?: string | null;
  /** Ignores the keys, e.g. while attempts are locked out. */
  disabled?: boolean;
  /** Called with the whole PIN as the last digit lands; the dots clear at once. */
  onComplete: (pin: string) => void;
  footer?: ReactNode;
}

const DIGIT_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];

/**
 * Dots and a number pad of our own rather than the system keyboard: the digits
 * never reach a text field (so nothing can echo, autofill or log them), and the
 * pad looks the same on every phone.
 */
export function PinPad({
  title,
  subtitle,
  error,
  disabled = false,
  onComplete,
  footer,
}: PinPadProps) {
  const theme = useTheme();
  const [digits, setDigits] = useState('');

  const press = (digit: string) => {
    if (disabled || digits.length >= PIN_LENGTH) {
      return;
    }
    const next = digits + digit;
    if (next.length === PIN_LENGTH) {
      setDigits('');
      onComplete(next);
      return;
    }
    setDigits(next);
  };

  const erase = () => {
    if (!disabled) {
      setDigits((current) => current.slice(0, -1));
    }
  };

  const renderKey = (digit: string) => (
    <PressableScale
      key={digit}
      testID={`pin-key-${digit}`}
      accessibilityRole="button"
      accessibilityLabel={`Angka ${digit}`}
      disabled={disabled}
      onPress={() => press(digit)}
      style={[styles.key, { backgroundColor: theme.surfaceMuted }]}>
      <Text style={[styles.keyLabel, { color: theme.text }]}>{digit}</Text>
    </PressableScale>
  );

  return (
    <View style={styles.container}>
      <View style={styles.heading}>
        <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{subtitle}</Text>
        ) : null}
      </View>

      <View
        style={styles.dots}
        accessible
        accessibilityLabel={`${digits.length} dari ${PIN_LENGTH} angka terisi`}>
        {Array.from({ length: PIN_LENGTH }, (_, index) => {
          const isFilled = index < digits.length;
          return (
            <View
              key={index}
              testID={`pin-dot-${index}`}
              accessibilityState={{ selected: isFilled }}
              style={[
                styles.dot,
                { borderColor: theme.primary },
                isFilled && { backgroundColor: theme.primary },
              ]}
            />
          );
        })}
      </View>

      <Text style={[styles.error, { color: theme.expense }]}>{error ?? ' '}</Text>

      <View style={[styles.pad, { opacity: disabled ? 0.4 : 1 }]}>
        {DIGIT_ROWS.map((row) => (
          <View key={row.join('')} style={styles.padRow}>
            {row.map(renderKey)}
          </View>
        ))}
        <View style={styles.padRow}>
          <View style={styles.key} />
          {renderKey('0')}
          <PressableScale
            testID="pin-key-back"
            accessibilityRole="button"
            accessibilityLabel="Hapus angka terakhir"
            disabled={disabled}
            onPress={erase}
            style={styles.key}>
            <Ionicons name="backspace-outline" size={26} color={theme.text} />
          </PressableScale>
        </View>
      </View>

      {footer}
    </View>
  );
}

const KEY_SIZE = 72;

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.three },
  heading: { alignItems: 'center', gap: Spacing.one },
  title: { fontSize: 20, fontWeight: '700', textAlign: 'center' },
  subtitle: { fontSize: 13, textAlign: 'center' },
  dots: { flexDirection: 'row', gap: Spacing.three, paddingVertical: Spacing.two },
  dot: { width: 14, height: 14, borderRadius: Radius.pill, borderWidth: 2 },
  error: {
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
    minHeight: 36,
    paddingHorizontal: Spacing.four,
  },
  pad: { gap: Spacing.three },
  padRow: { flexDirection: 'row', gap: Spacing.four, justifyContent: 'center' },
  key: {
    width: KEY_SIZE,
    height: KEY_SIZE,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyLabel: { fontSize: 26, fontWeight: '600' },
});
