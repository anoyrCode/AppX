import { router, useLocalSearchParams } from 'expo-router';
import { Alert, StyleSheet, Text } from 'react-native';

import { TaskForm } from '@/components/task/TaskForm';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Spacing } from '@/constants/theme';
import { useTasks } from '@/features/task/useTasks';
import { useSubmitGuard } from '@/hooks/use-submit-guard';
import { useTheme } from '@/hooks/use-theme';
import { formatDate } from '@/lib/formatDate';
import type { CreateTaskInput } from '@/features/task/taskRepository';

export default function EditTaskScreen() {
  const theme = useTheme();
  const params = useLocalSearchParams<{ id: string }>();
  const { progress, updateTask, removeTask, markComplete } = useTasks();
  // A second completion would advance a recurring task one occurrence
  // further, silently skipping one the user never did.
  const submitCompletion = useSubmitGuard();

  const item = progress.find((entry) => entry.task.id === params.id);

  if (!item) {
    return null;
  }

  const handleSubmit = async (input: CreateTaskInput) => {
    await updateTask(item.task.id, input);
    router.back();
  };

  const handleDelete = () => {
    Alert.alert('Hapus Tugas', `Tugas ${item.task.title} akan dihapus.`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await removeTask(item.task.id);
          router.back();
        },
      },
    ]);
  };

  const handleMarkComplete = () => {
    void submitCompletion(() => markComplete(item.task.id));
  };

  return (
    <Screen>
      <ScreenHeader
        title="Edit Tugas"
        subtitle={`Jatuh tempo ${formatDate(item.nextDueDate)}`}
        onBack={() => router.back()}
      />

      {item.status !== 'completed' && (
        <Card style={styles.completeCard}>
          <Text style={[styles.completeTitle, { color: theme.text }]}>Belum ditandai selesai</Text>
          <Button testID="task-mark-complete" label="Tandai Selesai" onPress={handleMarkComplete} />
        </Card>
      )}

      <TaskForm
        initialValues={{
          title: item.task.title,
          dueDate: item.task.dueDate,
          priority: item.task.priority,
          recurrence: item.task.recurrence,
          recurrenceEndDate: item.task.recurrenceEndDate,
          maxOccurrences: item.task.maxOccurrences != null ? String(item.task.maxOccurrences) : '',
        }}
        submitLabel="Update Tugas"
        onSubmit={handleSubmit}
        onDelete={handleDelete}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  completeCard: { gap: Spacing.two, marginBottom: Spacing.three, alignItems: 'flex-start' },
  completeTitle: { fontSize: 14, fontWeight: '600' },
});
