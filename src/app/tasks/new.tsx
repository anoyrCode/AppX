import { router } from 'expo-router';

import { TaskForm } from '@/components/task/TaskForm';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { useTasks } from '@/features/task/useTasks';
import type { CreateTaskInput } from '@/features/task/taskRepository';

export default function NewTaskScreen() {
  const { createTask } = useTasks();

  const handleSubmit = async (input: CreateTaskInput) => {
    await createTask(input);
    router.back();
  };

  return (
    <Screen>
      <ScreenHeader title="Tambah Tugas" subtitle="Tugas keuangan baru" onBack={() => router.back()} />
      <TaskForm submitLabel="Simpan Tugas" onSubmit={handleSubmit} />
    </Screen>
  );
}
