import { router, useLocalSearchParams } from 'expo-router';
import { Alert } from 'react-native';

import { BudgetForm } from '@/components/budget/BudgetForm';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { useBudgets } from '@/features/budget/useBudgets';
import { useCategories } from '@/features/category/useCategories';
import { formatMonthKey, monthKey } from '@/lib/month';
import { formatAmountInput } from '@/lib/parseAmount';

export default function EditBudgetScreen() {
  const params = useLocalSearchParams<{ id: string; month?: string }>();
  const month = params.month ?? monthKey(new Date());
  const { progress, updateBudget, removeBudget } = useBudgets(month);
  const { categories } = useCategories();

  const item = progress.find((entry) => entry.budget.id === params.id);

  if (!item) {
    return null;
  }

  const category = categories.find((entry) => entry.id === item.budget.categoryId);

  const handleSubmit = async (input: { categoryId: string; amount: number }) => {
    await updateBudget(item.budget.id, { amount: input.amount });
    router.back();
  };

  const handleDelete = () => {
    Alert.alert('Hapus Budget', `Budget ${category?.name ?? 'ini'} akan dihapus.`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await removeBudget(item.budget.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <Screen>
      <ScreenHeader
        title="Edit Budget"
        subtitle={formatMonthKey(item.budget.month)}
        onBack={() => router.back()}
      />
      <BudgetForm
        categories={[]}
        initialValues={{ categoryId: item.budget.categoryId, amount: formatAmountInput(item.budget.amount) }}
        lockCategory
        lockedCategoryName={category?.name}
        submitLabel="Update Budget"
        onSubmit={handleSubmit}
        onDelete={handleDelete}
      />
    </Screen>
  );
}
