import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SelectField } from '@/components/ui/select-field';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useSubmitGuard } from '@/hooks/use-submit-guard';
import { useTabBarHeight } from '@/hooks/use-tab-bar-height';
import { useTheme } from '@/hooks/use-theme';
import { parseAmount } from '@/lib/parseAmount';

export interface BudgetFormCategory {
  id: string;
  label: string;
  color: string;
}

export interface BudgetFormValues {
  categoryId: string | null;
  amount: string;
}

export interface BudgetFormProps {
  categories: BudgetFormCategory[];
  initialValues?: BudgetFormValues;
  /** Editing keeps the budget on its original category — only the limit changes. */
  lockCategory?: boolean;
  lockedCategoryName?: string;
  submitLabel: string;
  onSubmit: (input: { categoryId: string; amount: number }) => void | Promise<void>;
  onDelete?: () => void;
}

export function BudgetForm({
  categories,
  initialValues,
  lockCategory = false,
  lockedCategoryName,
  submitLabel,
  onSubmit,
  onDelete,
}: BudgetFormProps) {
  const theme = useTheme();
  const tabBarHeight = useTabBarHeight();
  const submit = useSubmitGuard();
  const [categoryId, setCategoryId] = useState<string | null>(initialValues?.categoryId ?? null);
  const [amountText, setAmountText] = useState(initialValues?.amount ?? '');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = () => {
    if (!categoryId) {
      setError('Pilih kategori dulu');
      return;
    }
    const amount = parseAmount(amountText);
    if (amount === null || amount <= 0) {
      setError('Limit harus lebih dari 0');
      return;
    }
    setError(null);
    void submit(() => onSubmit({ categoryId, amount }));
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + Spacing.four }]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      {lockCategory ? (
        <Card style={styles.lockedCategory}>
          <Text style={[styles.lockedLabel, { color: theme.textSecondary }]}>Kategori</Text>
          <Text style={[styles.lockedValue, { color: theme.text }]}>
            {lockedCategoryName ?? 'Kategori'}
          </Text>
        </Card>
      ) : (
        <SelectField
          testID="budget-form-category"
          label="Kategori"
          placeholder="Pilih kategori"
          options={categories.map((category) => ({
            value: category.id,
            label: category.label,
            color: category.color,
          }))}
          value={categoryId}
          onChange={setCategoryId}
        />
      )}

      <TextField
        testID="budget-form-amount"
        label="Limit Bulanan"
        value={amountText}
        onChangeText={setAmountText}
        keyboardType="numeric"
        placeholder="0"
      />

      {error && <Text style={[styles.error, { color: theme.expense }]}>{error}</Text>}

      <Button
        testID="budget-form-submit"
        label={submitLabel}
        onPress={handleSubmit}
        style={styles.submit}
      />

      {onDelete && (
        <Button
          testID="budget-form-delete"
          label="Hapus Budget"
          variant="danger"
          onPress={onDelete}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: Spacing.three },
  lockedCategory: { gap: 2 },
  lockedLabel: { fontSize: 13, fontWeight: '600' },
  lockedValue: { fontSize: 16, fontWeight: '600' },
  error: { fontSize: 13, fontWeight: '500' },
  submit: { marginTop: Spacing.two },
});
