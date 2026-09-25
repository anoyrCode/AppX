import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';

import { GoalForm } from '@/components/goal/GoalForm';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useGoals } from '@/features/goal/useGoals';
import { useSubmitGuard } from '@/hooks/use-submit-guard';
import { useTheme } from '@/hooks/use-theme';
import { formatAmountInput, parseAmount } from '@/lib/parseAmount';
import { formatCurrency } from '@/lib/formatCurrency';
import type { CreateGoalInput } from '@/features/goal/goalRepository';

type AllocationDirection = 'contribute' | 'withdraw';

const ALLOCATION_OPTIONS: { value: AllocationDirection; label: string }[] = [
  { value: 'contribute', label: 'Setor' },
  { value: 'withdraw', label: 'Tarik' },
];

export default function EditGoalScreen() {
  const theme = useTheme();
  const params = useLocalSearchParams<{ id: string }>();
  const { progress, updateGoal, removeGoal, addAllocation } = useGoals();
  const [direction, setDirection] = useState<AllocationDirection>('contribute');
  const [allocationText, setAllocationText] = useState('');
  const [allocationError, setAllocationError] = useState<string | null>(null);
  // The field is only cleared once the save lands, so a second tap before
  // then would record the same deposit or withdrawal again.
  const submitAllocation = useSubmitGuard();

  const item = progress.find((entry) => entry.goal.id === params.id);

  if (!item) {
    return null;
  }

  const handleSubmit = async (input: CreateGoalInput) => {
    await updateGoal(item.goal.id, input);
    router.back();
  };

  const handleDelete = () => {
    Alert.alert('Hapus Goal', `Goal ${item.goal.name} akan dihapus.`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await removeGoal(item.goal.id);
          router.back();
        },
      },
    ]);
  };

  const handleAllocationSubmit = () => {
    const amount = parseAmount(allocationText);
    if (amount === null || amount <= 0) {
      setAllocationError('Jumlah harus lebih dari 0');
      return;
    }
    void submitAllocation(async () => {
      try {
        await addAllocation(item.goal.id, direction === 'withdraw' ? -amount : amount);
        setAllocationText('');
        setAllocationError(null);
      } catch (submitError) {
        setAllocationError(submitError instanceof Error ? submitError.message : 'Gagal menyimpan');
      }
    });
  };

  return (
    <Screen>
      <ScreenHeader
        title="Edit Goal"
        subtitle={`${formatCurrency(item.saved)} dari ${formatCurrency(item.goal.targetAmount)}`}
        onBack={() => router.back()}
      />

      <Card style={styles.allocationCard}>
        <Text style={[styles.allocationTitle, { color: theme.text }]}>Kelola Tabungan</Text>
        <SegmentedControl options={ALLOCATION_OPTIONS} value={direction} onChange={setDirection} />
        <TextField
          testID="goal-allocation-amount"
          label="Jumlah"
          value={allocationText}
          onChangeText={setAllocationText}
          keyboardType="numeric"
          placeholder="0"
        />
        {allocationError && (
          <Text style={[styles.allocationError, { color: theme.expense }]}>{allocationError}</Text>
        )}
        <Button
          testID="goal-allocation-submit"
          label={direction === 'withdraw' ? 'Tarik Dana' : 'Setor Dana'}
          onPress={handleAllocationSubmit}
        />
      </Card>

      <GoalForm
        initialValues={{
          name: item.goal.name,
          targetAmount: formatAmountInput(item.goal.targetAmount),
          targetDate: item.goal.targetDate,
          priority: item.goal.priority,
        }}
        submitLabel="Update Goal"
        onSubmit={handleSubmit}
        onDelete={handleDelete}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  allocationCard: { gap: Spacing.two, marginBottom: Spacing.three },
  allocationTitle: { fontSize: 15, fontWeight: '600' },
  allocationError: { fontSize: 13, fontWeight: '500' },
});
