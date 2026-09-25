import { Alert } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import EditTaskScreen from '@/app/tasks/[id]';

const mockUpdateTask = jest.fn();
const mockRemoveTask = jest.fn();
const mockMarkComplete = jest.fn();
const mockBack = jest.fn();
const mockUseTasks = jest.fn();

function sampleProgress(overrides: Partial<{ status: 'upcoming' | 'completed' | 'overdue' }> = {}) {
  return {
    task: {
      id: 't1',
      title: 'Bayar cicilan motor',
      dueDate: new Date(2026, 4, 24),
      priority: 'high' as const,
      recurrence: 'once' as const,
      recurrenceEndDate: null,
      maxOccurrences: null,
      notificationId: 'notif-1',
      createdAt: new Date(),
    },
    completionsCount: 0,
    nextDueDate: new Date(2026, 4, 24),
    status: 'upcoming' as const,
    recurrenceEnded: false,
    ...overrides,
  };
}

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: 't1' }),
  router: { back: () => mockBack() },
}));

jest.mock('@/features/task/useTasks', () => ({
  useTasks: () => mockUseTasks(),
}));

describe('Edit task screen', () => {
  beforeEach(() => {
    mockUpdateTask.mockReset();
    mockRemoveTask.mockReset();
    mockMarkComplete.mockReset();
    mockBack.mockReset();
    mockUseTasks.mockReset();
    mockUseTasks.mockReturnValue({
      progress: [sampleProgress()],
      updateTask: mockUpdateTask,
      removeTask: mockRemoveTask,
      markComplete: mockMarkComplete,
    });
  });

  it('pre-fills the task fields', async () => {
    const { getByTestId } = await render(<EditTaskScreen />);

    expect(getByTestId('task-form-title').props.value).toBe('Bayar cicilan motor');
  });

  it('updates the task on submit', async () => {
    const { getByTestId } = await render(<EditTaskScreen />);

    await fireEvent.changeText(getByTestId('task-form-title'), 'Bayar cicilan motor NMAX');
    await fireEvent.press(getByTestId('task-form-submit'));

    await waitFor(() =>
      expect(mockUpdateTask).toHaveBeenCalledWith(
        't1',
        expect.objectContaining({ title: 'Bayar cicilan motor NMAX' })
      )
    );
  });

  it('deletes the task when confirmed', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, buttons) => {
      buttons?.find((button) => button.style === 'destructive')?.onPress?.();
    });

    const { getByTestId } = await render(<EditTaskScreen />);
    await fireEvent.press(getByTestId('task-form-delete'));

    await waitFor(() => expect(mockRemoveTask).toHaveBeenCalledWith('t1'));

    alertSpy.mockRestore();
  });

  it('marks the task complete', async () => {
    const { getByTestId } = await render(<EditTaskScreen />);

    await fireEvent.press(getByTestId('task-mark-complete'));

    await waitFor(() => expect(mockMarkComplete).toHaveBeenCalledWith('t1'));
  });

  it('records a single completion when "Tandai Selesai" is tapped twice', async () => {
    // A second completion advances a recurring task one more occurrence,
    // silently skipping one the user never did.
    const { getByTestId } = await render(<EditTaskScreen />);

    await fireEvent.press(getByTestId('task-mark-complete'));
    await fireEvent.press(getByTestId('task-mark-complete'));

    await waitFor(() => expect(mockMarkComplete).toHaveBeenCalledTimes(1));
  });

  it('hides the mark-complete action once the task is already completed', async () => {
    mockUseTasks.mockReturnValue({
      progress: [sampleProgress({ status: 'completed' })],
      updateTask: mockUpdateTask,
      removeTask: mockRemoveTask,
      markComplete: mockMarkComplete,
    });

    const { queryByTestId } = await render(<EditTaskScreen />);

    expect(queryByTestId('task-mark-complete')).toBeNull();
  });
});
