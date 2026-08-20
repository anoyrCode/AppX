import { router } from 'expo-router';

import { GoalForm } from '@/components/goal/GoalForm';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { useGoals } from '@/features/goal/useGoals';
import type { CreateGoalInput } from '@/features/goal/goalRepository';

export default function NewGoalScreen() {
  const { createGoal } = useGoals();

  const handleSubmit = async (input: CreateGoalInput) => {
    await createGoal(input);
    router.back();
  };

  return (
    <Screen>
      <ScreenHeader title="Tambah Goal" subtitle="Target tabungan baru" onBack={() => router.back()} />
      <GoalForm submitLabel="Simpan Goal" onSubmit={handleSubmit} />
    </Screen>
  );
}
