import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { SelectField } from '@/components/ui/select-field';
import { TextField } from '@/components/ui/text-field';
import { Radius, Spacing } from '@/constants/theme';
import { useSubmitGuard } from '@/hooks/use-submit-guard';
import { useTabBarHeight } from '@/hooks/use-tab-bar-height';
import { useTheme } from '@/hooks/use-theme';
import { parseAmount } from '@/lib/parseAmount';
import { addMonths, formatDate, startOfDay } from '@/lib/formatDate';
import type { GoalPriority } from '@/features/goal/goalRepository';

const PRIORITY_OPTIONS: { value: GoalPriority; label: string }[] = [
  { value: 'high', label: 'Tinggi' },
  { value: 'medium', label: 'Sedang' },
  { value: 'low', label: 'Rendah' },
];

const DATE_PRESETS = [
  { label: '3 bulan', months: 3 },
  { label: '6 bulan', months: 6 },
  { label: '1 tahun', months: 12 },
];

export interface GoalFormValues {
  name: string;
  targetAmount: string;
  targetDate: Date | null;
  priority: GoalPriority;
}

export interface GoalFormProps {
  initialValues?: GoalFormValues;
  submitLabel: string;
  onSubmit: (input: {
    name: string;
    targetAmount: number;
    targetDate: Date | null;
    priority: GoalPriority;
  }) => void | Promise<void>;
  onDelete?: () => void;
}

export function GoalForm({ initialValues, submitLabel, onSubmit, onDelete }: GoalFormProps) {
  const theme = useTheme();
  const tabBarHeight = useTabBarHeight();
  const submit = useSubmitGuard();
  const [name, setName] = useState(initialValues?.name ?? '');
  const [amountText, setAmountText] = useState(initialValues?.targetAmount ?? '');
  const [targetDate, setTargetDate] = useState<Date | null>(initialValues?.targetDate ?? null);
  const [priority, setPriority] = useState<GoalPriority>(initialValues?.priority ?? 'medium');
  const [error, setError] = useState<string | null>(null);

  // startOfDay keeps this stable across re-renders on the same calendar day,
  // so the preset chip a user just tapped still shows as selected.
  const today = startOfDay(new Date());
  const datePresets = DATE_PRESETS.map((preset) => ({
    label: preset.label,
    value: addMonths(today, preset.months),
  }));

  const handleSubmit = () => {
    if (name.trim().length === 0) {
      setError('Nama goal wajib diisi');
      return;
    }
    const targetAmount = parseAmount(amountText);
    if (targetAmount === null || targetAmount <= 0) {
      setError('Target harus lebih dari 0');
      return;
    }
    setError(null);
    void submit(() => onSubmit({ name: name.trim(), targetAmount, targetDate, priority }));
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + Spacing.four }]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <TextField
        testID="goal-form-name"
        label="Nama Goal"
        value={name}
        onChangeText={setName}
        placeholder="mis. Dana Darurat"
      />

      <TextField
        testID="goal-form-amount"
        label="Target Jumlah"
        value={amountText}
        onChangeText={setAmountText}
        keyboardType="numeric"
        placeholder="0"
      />

      <SelectField
        testID="goal-form-priority"
        label="Prioritas"
        placeholder="Pilih prioritas"
        options={PRIORITY_OPTIONS}
        value={priority}
        onChange={(value) => setPriority(value as GoalPriority)}
      />

      <View style={styles.group}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>Target Tanggal (opsional)</Text>
        <View style={styles.dateRow}>
          {datePresets.map((preset) => {
            const selected = targetDate?.getTime() === preset.value.getTime();
            return (
              <Pressable
                key={preset.label}
                testID={`goal-form-date-${preset.label}`}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setTargetDate(preset.value)}
                style={[
                  styles.dateChip,
                  { backgroundColor: selected ? theme.primary : theme.surfaceMuted },
                ]}>
                <Text style={{ color: selected ? '#FFFFFF' : theme.textSecondary, fontWeight: '600' }}>
                  {preset.label}
                </Text>
              </Pressable>
            );
          })}
          <Pressable
            testID="goal-form-date-none"
            accessibilityRole="button"
            accessibilityState={{ selected: targetDate === null }}
            onPress={() => setTargetDate(null)}
            style={[
              styles.dateChip,
              { backgroundColor: targetDate === null ? theme.primary : theme.surfaceMuted },
            ]}>
            <Text
              style={{
                color: targetDate === null ? '#FFFFFF' : theme.textSecondary,
                fontWeight: '600',
              }}>
              Tanpa tanggal
            </Text>
          </Pressable>
        </View>
        {targetDate && (
          <Text style={[styles.dateValue, { color: theme.textSecondary }]}>{formatDate(targetDate)}</Text>
        )}
      </View>

      {error && <Text style={[styles.error, { color: theme.expense }]}>{error}</Text>}

      <Button testID="goal-form-submit" label={submitLabel} onPress={handleSubmit} style={styles.submit} />

      {onDelete && (
        <Button testID="goal-form-delete" label="Hapus Goal" variant="danger" onPress={onDelete} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: Spacing.three },
  group: { gap: Spacing.two },
  label: { fontSize: 13, fontWeight: '600' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  dateChip: { paddingVertical: Spacing.two, paddingHorizontal: Spacing.three, borderRadius: Radius.pill },
  dateValue: { fontSize: 13 },
  error: { fontSize: 13, fontWeight: '500' },
  submit: { marginTop: Spacing.two },
});
