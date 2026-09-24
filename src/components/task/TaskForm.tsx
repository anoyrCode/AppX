import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { SelectField } from '@/components/ui/select-field';
import { TextField } from '@/components/ui/text-field';
import { Radius, Spacing } from '@/constants/theme';
import { useSubmitGuard } from '@/hooks/use-submit-guard';
import { useTabBarHeight } from '@/hooks/use-tab-bar-height';
import { useTheme } from '@/hooks/use-theme';
import { addDays, addMonths, formatDate, startOfDay } from '@/lib/formatDate';
import type { TaskPriority, TaskRecurrence } from '@/features/task/taskRepository';

const PRIORITY_OPTIONS: { value: TaskPriority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

const RECURRENCE_OPTIONS: { value: TaskRecurrence; label: string }[] = [
  { value: 'once', label: 'Sekali' },
  { value: 'daily', label: 'Harian' },
  { value: 'weekly', label: 'Mingguan' },
  { value: 'monthly', label: 'Bulanan' },
  { value: 'yearly', label: 'Tahunan' },
];

const DUE_DATE_PRESETS = [
  { label: 'Hari ini', days: 0 },
  { label: 'Besok', days: 1 },
  { label: '3 hari lagi', days: 3 },
  { label: '1 minggu lagi', days: 7 },
];

const END_DATE_PRESETS = [
  { label: '3 bulan', months: 3 },
  { label: '6 bulan', months: 6 },
  { label: '1 tahun', months: 12 },
];

export interface TaskFormValues {
  title: string;
  dueDate: Date;
  priority: TaskPriority;
  recurrence: TaskRecurrence;
  recurrenceEndDate: Date | null;
  maxOccurrences: string;
}

export interface TaskFormProps {
  initialValues?: TaskFormValues;
  submitLabel: string;
  onSubmit: (input: {
    title: string;
    dueDate: Date;
    priority: TaskPriority;
    recurrence: TaskRecurrence;
    recurrenceEndDate: Date | null;
    maxOccurrences: number | null;
  }) => void | Promise<void>;
  onDelete?: () => void;
}

export function TaskForm({ initialValues, submitLabel, onSubmit, onDelete }: TaskFormProps) {
  const theme = useTheme();
  const tabBarHeight = useTabBarHeight();
  const submit = useSubmitGuard();
  const [title, setTitle] = useState(initialValues?.title ?? '');
  const [dueDate, setDueDate] = useState(initialValues?.dueDate ?? startOfDay(new Date()));
  const [priority, setPriority] = useState<TaskPriority>(initialValues?.priority ?? 'medium');
  const [recurrence, setRecurrence] = useState<TaskRecurrence>(initialValues?.recurrence ?? 'once');
  const [recurrenceEndDate, setRecurrenceEndDate] = useState<Date | null>(
    initialValues?.recurrenceEndDate ?? null
  );
  const [maxOccurrencesText, setMaxOccurrencesText] = useState(initialValues?.maxOccurrences ?? '');
  const [error, setError] = useState<string | null>(null);

  // startOfDay keeps these stable across re-renders on the same calendar day,
  // so a preset chip a user just tapped still shows as selected.
  const today = startOfDay(new Date());
  const dueDatePresets = DUE_DATE_PRESETS.map((preset) => ({
    label: preset.label,
    value: addDays(today, preset.days),
  }));
  const endDatePresets = END_DATE_PRESETS.map((preset) => ({
    label: preset.label,
    value: addMonths(today, preset.months),
  }));

  const isRecurring = recurrence !== 'once';

  const handleSubmit = () => {
    if (title.trim().length === 0) {
      setError('Judul tugas wajib diisi');
      return;
    }
    let maxOccurrences: number | null = null;
    if (isRecurring && maxOccurrencesText.trim().length > 0) {
      maxOccurrences = Number(maxOccurrencesText);
      if (!Number.isInteger(maxOccurrences) || maxOccurrences <= 0) {
        setError('Jumlah maksimal pengulangan harus bilangan bulat lebih dari 0');
        return;
      }
    }
    setError(null);
    void submit(() =>
      onSubmit({
        title: title.trim(),
        dueDate,
        priority,
        recurrence,
        recurrenceEndDate: isRecurring ? recurrenceEndDate : null,
        maxOccurrences,
      })
    );
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + Spacing.four }]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <TextField
        testID="task-form-title"
        label="Judul Tugas"
        value={title}
        onChangeText={setTitle}
        placeholder="mis. Bayar cicilan motor"
      />

      <View style={styles.group}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>Jatuh Tempo</Text>
        <View style={styles.chipRow}>
          {dueDatePresets.map((preset) => {
            const selected = dueDate.getTime() === preset.value.getTime();
            return (
              <Pressable
                key={preset.label}
                testID={`task-form-due-${preset.label}`}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setDueDate(preset.value)}
                style={[styles.chip, { backgroundColor: selected ? theme.primary : theme.surfaceMuted }]}>
                <Text style={{ color: selected ? '#FFFFFF' : theme.textSecondary, fontWeight: '600' }}>
                  {preset.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={[styles.dateValue, { color: theme.textSecondary }]}>{formatDate(dueDate)}</Text>
      </View>

      <SelectField
        testID="task-form-priority"
        label="Prioritas"
        placeholder="Pilih prioritas"
        options={PRIORITY_OPTIONS}
        value={priority}
        onChange={(value) => setPriority(value as TaskPriority)}
      />

      <SelectField
        testID="task-form-recurrence"
        label="Pengulangan"
        placeholder="Pilih pengulangan"
        options={RECURRENCE_OPTIONS}
        value={recurrence}
        onChange={(value) => setRecurrence(value as TaskRecurrence)}
      />

      {isRecurring && (
        <>
          <View style={styles.group}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              Tanggal Berakhir (opsional)
            </Text>
            <View style={styles.chipRow}>
              {endDatePresets.map((preset) => {
                const selected = recurrenceEndDate?.getTime() === preset.value.getTime();
                return (
                  <Pressable
                    key={preset.label}
                    testID={`task-form-end-${preset.label}`}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setRecurrenceEndDate(preset.value)}
                    style={[
                      styles.chip,
                      { backgroundColor: selected ? theme.primary : theme.surfaceMuted },
                    ]}>
                    <Text
                      style={{ color: selected ? '#FFFFFF' : theme.textSecondary, fontWeight: '600' }}>
                      {preset.label}
                    </Text>
                  </Pressable>
                );
              })}
              <Pressable
                testID="task-form-end-none"
                accessibilityRole="button"
                accessibilityState={{ selected: recurrenceEndDate === null }}
                onPress={() => setRecurrenceEndDate(null)}
                style={[
                  styles.chip,
                  { backgroundColor: recurrenceEndDate === null ? theme.primary : theme.surfaceMuted },
                ]}>
                <Text
                  style={{
                    color: recurrenceEndDate === null ? '#FFFFFF' : theme.textSecondary,
                    fontWeight: '600',
                  }}>
                  Tanpa batas
                </Text>
              </Pressable>
            </View>
            {recurrenceEndDate && (
              <Text style={[styles.dateValue, { color: theme.textSecondary }]}>
                {formatDate(recurrenceEndDate)}
              </Text>
            )}
          </View>

          <TextField
            testID="task-form-max-occurrences"
            label="Jumlah Maksimal Pengulangan (opsional)"
            value={maxOccurrencesText}
            onChangeText={setMaxOccurrencesText}
            keyboardType="numeric"
            placeholder="mis. 12"
          />
        </>
      )}

      {error && <Text style={[styles.error, { color: theme.expense }]}>{error}</Text>}

      <Button testID="task-form-submit" label={submitLabel} onPress={handleSubmit} style={styles.submit} />

      {onDelete && (
        <Button testID="task-form-delete" label="Hapus Tugas" variant="danger" onPress={onDelete} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: Spacing.three },
  group: { gap: Spacing.two },
  label: { fontSize: 13, fontWeight: '600' },
  chipRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  chip: { paddingVertical: Spacing.two, paddingHorizontal: Spacing.three, borderRadius: Radius.pill },
  dateValue: { fontSize: 13 },
  error: { fontSize: 13, fontWeight: '500' },
  submit: { marginTop: Spacing.two },
});
