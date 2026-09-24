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
import { addDays, addMonths, formatDate, startOfDay } from '@/lib/formatDate';
import type { BillRecurrence } from '@/features/bill/billRepository';

const RECURRENCE_OPTIONS: { value: BillRecurrence; label: string }[] = [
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

export interface BillFormValues {
  name: string;
  amount: string;
  dueDate: Date;
  recurrence: BillRecurrence;
  recurrenceEndDate: Date | null;
  maxPayments: string;
}

export interface BillFormProps {
  initialValues?: BillFormValues;
  submitLabel: string;
  onSubmit: (input: {
    name: string;
    amount: number;
    dueDate: Date;
    recurrence: BillRecurrence;
    recurrenceEndDate: Date | null;
    maxPayments: number | null;
  }) => void | Promise<void>;
  onDelete?: () => void;
}

export function BillForm({ initialValues, submitLabel, onSubmit, onDelete }: BillFormProps) {
  const theme = useTheme();
  const tabBarHeight = useTabBarHeight();
  const submit = useSubmitGuard();
  const [name, setName] = useState(initialValues?.name ?? '');
  const [amountText, setAmountText] = useState(initialValues?.amount ?? '');
  const [dueDate, setDueDate] = useState(initialValues?.dueDate ?? startOfDay(new Date()));
  const [recurrence, setRecurrence] = useState<BillRecurrence>(initialValues?.recurrence ?? 'once');
  const [recurrenceEndDate, setRecurrenceEndDate] = useState<Date | null>(
    initialValues?.recurrenceEndDate ?? null
  );
  const [maxPaymentsText, setMaxPaymentsText] = useState(initialValues?.maxPayments ?? '');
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
    if (name.trim().length === 0) {
      setError('Nama tagihan wajib diisi');
      return;
    }
    const amount = parseAmount(amountText);
    if (amount === null || amount <= 0) {
      setError('Jumlah harus lebih dari 0');
      return;
    }
    let maxPayments: number | null = null;
    if (isRecurring && maxPaymentsText.trim().length > 0) {
      maxPayments = Number(maxPaymentsText);
      if (!Number.isInteger(maxPayments) || maxPayments <= 0) {
        setError('Jumlah maksimal pembayaran harus bilangan bulat lebih dari 0');
        return;
      }
    }
    setError(null);
    void submit(() =>
      onSubmit({
        name: name.trim(),
        amount,
        dueDate,
        recurrence,
        recurrenceEndDate: isRecurring ? recurrenceEndDate : null,
        maxPayments,
      })
    );
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + Spacing.four }]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <TextField
        testID="bill-form-name"
        label="Nama Tagihan"
        value={name}
        onChangeText={setName}
        placeholder="mis. Listrik PLN"
      />

      <TextField
        testID="bill-form-amount"
        label="Jumlah"
        value={amountText}
        onChangeText={setAmountText}
        keyboardType="numeric"
        placeholder="0"
      />

      <View style={styles.group}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>Jatuh Tempo</Text>
        <View style={styles.chipRow}>
          {dueDatePresets.map((preset) => {
            const selected = dueDate.getTime() === preset.value.getTime();
            return (
              <Pressable
                key={preset.label}
                testID={`bill-form-due-${preset.label}`}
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
        testID="bill-form-recurrence"
        label="Pengulangan"
        placeholder="Pilih pengulangan"
        options={RECURRENCE_OPTIONS}
        value={recurrence}
        onChange={(value) => setRecurrence(value as BillRecurrence)}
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
                    testID={`bill-form-end-${preset.label}`}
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
                testID="bill-form-end-none"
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
            testID="bill-form-max-payments"
            label="Jumlah Maksimal Pembayaran (opsional)"
            value={maxPaymentsText}
            onChangeText={setMaxPaymentsText}
            keyboardType="numeric"
            placeholder="mis. 6"
          />
        </>
      )}

      {error && <Text style={[styles.error, { color: theme.expense }]}>{error}</Text>}

      <Button testID="bill-form-submit" label={submitLabel} onPress={handleSubmit} style={styles.submit} />

      {onDelete && (
        <Button testID="bill-form-delete" label="Hapus Tagihan" variant="danger" onPress={onDelete} />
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
