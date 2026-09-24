import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { SelectField } from '@/components/ui/select-field';
import { TextField } from '@/components/ui/text-field';
import { Radius, Spacing } from '@/constants/theme';
import { useSubmitGuard } from '@/hooks/use-submit-guard';
import { useTabBarHeight } from '@/hooks/use-tab-bar-height';
import { useTheme } from '@/hooks/use-theme';
import { formatDate, startOfDay } from '@/lib/formatDate';
import { parseAmount } from '@/lib/parseAmount';
import type {
  CreateTransactionInput,
  TransactionType,
} from '@/features/transaction/transactionRepository';

const TYPE_OPTIONS: { value: TransactionType; label: string }[] = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
];

export interface TransactionFormWallet {
  id: string;
  label: string;
}

export interface TransactionFormCategory {
  id: string;
  label: string;
  color: string;
  type: TransactionType;
}

export interface TransactionFormValues {
  amount: string;
  type: TransactionType;
  categoryId: string | null;
  walletId: string | null;
  note: string;
  occurredAt: Date;
}

export interface TransactionFormProps {
  wallets: TransactionFormWallet[];
  categories: TransactionFormCategory[];
  initialValues?: TransactionFormValues;
  submitLabel: string;
  onSubmit: (input: CreateTransactionInput) => void | Promise<void>;
  onDelete?: () => void;
}

export function TransactionForm({
  wallets,
  categories,
  initialValues,
  submitLabel,
  onSubmit,
  onDelete,
}: TransactionFormProps) {
  const theme = useTheme();
  const tabBarHeight = useTabBarHeight();
  const submit = useSubmitGuard();
  const [amountText, setAmountText] = useState(initialValues?.amount ?? '');
  const [type, setType] = useState<TransactionType>(initialValues?.type ?? 'expense');
  const [categoryId, setCategoryId] = useState<string | null>(initialValues?.categoryId ?? null);
  const [walletId, setWalletId] = useState<string | null>(initialValues?.walletId ?? null);
  const [note, setNote] = useState(initialValues?.note ?? '');
  const [occurredAt, setOccurredAt] = useState(startOfDay(initialValues?.occurredAt ?? new Date()));
  const [error, setError] = useState<string | null>(null);

  /** Expense entries must not be filed under an income category, and vice versa. */
  const visibleCategories = useMemo(
    () => categories.filter((category) => category.type === type),
    [categories, type]
  );

  const handleChangeType = (nextType: TransactionType) => {
    setType(nextType);
    setCategoryId(null);
  };

  const today = startOfDay(new Date());
  const yesterday = startOfDay(new Date(Date.now() - 24 * 60 * 60 * 1000));
  const dateOptions = [
    { label: 'Hari ini', value: today },
    { label: 'Kemarin', value: yesterday },
  ];

  const handleSubmit = () => {
    const amount = parseAmount(amountText);
    if (amount === null || amount <= 0) {
      setError('Jumlah harus lebih dari 0');
      return;
    }
    if (!categoryId) {
      setError('Pilih kategori dulu');
      return;
    }
    if (!walletId) {
      setError('Pilih wallet dulu');
      return;
    }
    setError(null);
    void submit(() =>
      onSubmit({
        amount,
        type,
        categoryId,
        walletId,
        note: note.trim().length > 0 ? note.trim() : null,
        occurredAt,
      })
    );
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + Spacing.four }]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <SegmentedControl options={TYPE_OPTIONS} value={type} onChange={handleChangeType} />

      <View style={styles.amountBlock}>
        <Text style={[styles.amountLabel, { color: theme.textSecondary }]}>Jumlah</Text>
        <TextField
          testID="transaction-form-amount"
          label=""
          value={amountText}
          onChangeText={setAmountText}
          keyboardType="numeric"
          placeholder="0"
          style={[styles.amountInput, { color: type === 'income' ? theme.income : theme.expense }]}
        />
      </View>

      <SelectField
        testID="transaction-form-category"
        label="Kategori"
        placeholder="Pilih kategori"
        options={visibleCategories.map((category) => ({
          value: category.id,
          label: category.label,
          color: category.color,
        }))}
        value={categoryId}
        onChange={setCategoryId}
      />

      <SelectField
        testID="transaction-form-wallet"
        label="Wallet"
        placeholder="Pilih wallet"
        options={wallets.map((wallet) => ({ value: wallet.id, label: wallet.label }))}
        value={walletId}
        onChange={setWalletId}
      />

      <View style={styles.group}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>Tanggal</Text>
        <View style={styles.dateRow}>
          {dateOptions.map((option) => {
            const selected = option.value.getTime() === occurredAt.getTime();
            return (
              <Pressable
                key={option.label}
                testID={`transaction-form-date-${option.label}`}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setOccurredAt(option.value)}
                style={[
                  styles.dateChip,
                  { backgroundColor: selected ? theme.primary : theme.surfaceMuted },
                ]}>
                <Text
                  style={{ color: selected ? '#FFFFFF' : theme.textSecondary, fontWeight: '600' }}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
          <Text style={[styles.dateValue, { color: theme.textSecondary }]}>
            {formatDate(occurredAt)}
          </Text>
        </View>
      </View>

      <TextField
        testID="transaction-form-note"
        label="Catatan (opsional)"
        value={note}
        onChangeText={setNote}
        placeholder="mis. kopi pagi"
      />

      {error && <Text style={[styles.error, { color: theme.expense }]}>{error}</Text>}

      <Button
        testID="transaction-form-submit"
        label={submitLabel}
        onPress={handleSubmit}
        style={styles.submit}
      />

      {onDelete && (
        <Button
          testID="transaction-form-delete"
          label="Hapus Transaksi"
          variant="danger"
          onPress={onDelete}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: Spacing.three },
  amountBlock: { gap: Spacing.one },
  amountLabel: { fontSize: 13, fontWeight: '600' },
  amountInput: { fontSize: 28, fontWeight: '700', textAlign: 'center' },
  group: { gap: Spacing.two },
  label: { fontSize: 13, fontWeight: '600' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  dateChip: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
  },
  dateValue: { fontSize: 13, marginLeft: 'auto' },
  error: { fontSize: 13, fontWeight: '500' },
  submit: { marginTop: Spacing.two },
});
