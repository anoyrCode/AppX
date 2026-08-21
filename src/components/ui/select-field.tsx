import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export interface SelectOption {
  value: string;
  label: string;
  /** Optional leading dot colour, used by the category picker. */
  color?: string;
}

export interface SelectFieldProps {
  testID: string;
  label: string;
  placeholder: string;
  options: SelectOption[];
  value: string | null;
  onChange: (value: string) => void;
  error?: string | null;
}

/**
 * Pressable row that opens a modal list. Uses core RN `Modal` rather than a
 * native picker so no extra native dependency (and no dev-client rebuild) is
 * needed.
 */
export function SelectField({
  testID,
  label,
  placeholder,
  options,
  value,
  onChange,
  error,
}: SelectFieldProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  const handleSelect = (optionValue: string) => {
    onChange(optionValue);
    setOpen(false);
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: theme.textSecondary }]}>{label}</Text>

      <Pressable
        testID={`${testID}-trigger`}
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={[
          styles.trigger,
          {
            backgroundColor: theme.surfaceMuted,
            borderColor: error ? theme.expense : 'transparent',
          },
        ]}>
        {selected?.color && <View style={[styles.dot, { backgroundColor: selected.color }]} />}
        <Text
          style={[styles.triggerLabel, { color: selected ? theme.text : theme.textSecondary }]}
          numberOfLines={1}>
          {selected ? selected.label : placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={theme.textSecondary} />
      </Pressable>

      {error && <Text style={[styles.error, { color: theme.expense }]}>{error}</Text>}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable
            style={[
              styles.sheet,
              { backgroundColor: theme.surface, paddingBottom: Spacing.three + insets.bottom },
            ]}>
            <Text style={[styles.sheetTitle, { color: theme.text }]}>{label}</Text>
            <FlatList
              data={options}
              keyExtractor={(option) => option.value}
              renderItem={({ item }) => (
                <Pressable
                  testID={`${testID}-option-${item.value}`}
                  accessibilityRole="button"
                  onPress={() => handleSelect(item.value)}
                  style={[styles.option, { borderBottomColor: theme.border }]}>
                  {item.color && <View style={[styles.dot, { backgroundColor: item.color }]} />}
                  <Text style={[styles.optionLabel, { color: theme.text }]}>{item.label}</Text>
                  {item.value === value && (
                    <Ionicons name="checkmark" size={18} color={theme.primary} />
                  )}
                </Pressable>
              )}
              ListEmptyComponent={
                <Text style={[styles.empty, { color: theme.textSecondary }]}>
                  Belum ada pilihan.
                </Text>
              }
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.one },
  label: { fontSize: 13, fontWeight: '600' },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 4,
  },
  triggerLabel: { flex: 1, fontSize: 16 },
  dot: { width: 10, height: 10, borderRadius: Radius.pill },
  error: { fontSize: 12, fontWeight: '500' },
  backdrop: { flex: 1, backgroundColor: '#00000066', justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '60%',
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  sheetTitle: { fontSize: 16, fontWeight: '700' },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.three,
    borderBottomWidth: 1,
  },
  optionLabel: { flex: 1, fontSize: 15 },
  empty: { fontSize: 13, paddingVertical: Spacing.three },
});
