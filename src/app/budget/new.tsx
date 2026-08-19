import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { BudgetForm } from '@/components/budget/BudgetForm';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Spacing } from '@/constants/theme';
import { useBudgets } from '@/features/budget/useBudgets';
import { useCategories } from '@/features/category/useCategories';
import { useTheme } from '@/hooks/use-theme';
import { formatMonthKey, monthKey } from '@/lib/month';

export default function NewBudgetScreen() {
  const theme = useTheme();
  const params = useLocalSearchParams<{ month?: string }>();
  const month = params.month ?? monthKey(new Date());
  const { createBudget, isCategoryBudgeted } = useBudgets(month);
  const { byType } = useCategories();
  const [error, setError] = useState<string | null>(null);

  // Budgets only make sense for spending, and each category may hold one per month.
  const available = byType('expense').filter((category) => !isCategoryBudgeted(category.id));

  const handleSubmit = async (input: { categoryId: string; amount: number }) => {
    try {
      await createBudget({ ...input, month });
      router.back();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Gagal menyimpan budget');
    }
  };

  return (
    <Screen>
      <ScreenHeader
        title="Tambah Budget"
        subtitle={formatMonthKey(month)}
        onBack={() => router.back()}
      />

      {available.length === 0 ? (
        <Card style={styles.card}>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>
            Semua kategori sudah diatur
          </Text>
          <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
            Setiap kategori pengeluaran sudah punya budget bulan ini. Ubah salah satunya dari daftar
            budget.
          </Text>
        </Card>
      ) : (
        <>
          {error && <Text style={[styles.error, { color: theme.expense }]}>{error}</Text>}
          <BudgetForm
            categories={available.map((category) => ({
              id: category.id,
              label: category.name,
              color: category.color,
            }))}
            submitLabel="Simpan Budget"
            onSubmit={handleSubmit}
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.one },
  emptyTitle: { fontSize: 16, fontWeight: '600' },
  emptyBody: { fontSize: 13, lineHeight: 19 },
  error: { fontSize: 13, fontWeight: '500', paddingBottom: Spacing.two },
});
