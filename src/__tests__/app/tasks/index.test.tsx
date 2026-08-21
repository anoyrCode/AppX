import { fireEvent, render } from '@testing-library/react-native';
import TasksScreen from '@/app/tasks/index';
import type { TaskProgress, TaskStatus } from '@/features/task/calculateTaskStatus';

const mockUseTasks = jest.fn();
const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  router: { push: (...args: unknown[]) => mockPush(...args), back: jest.fn() },
}));

jest.mock('@/features/task/useTasks', () => ({
  useTasks: () => mockUseTasks(),
}));

function taskProgress(
  id: string,
  title: string,
  overrides: Partial<{ status: TaskStatus }> = {}
): TaskProgress {
  return {
    task: {
      id,
      title,
      dueDate: new Date(2026, 4, 24),
      priority: 'medium',
      recurrence: 'once',
      recurrenceEndDate: null,
      maxOccurrences: null,
      notificationId: null,
      createdAt: new Date(),
    },
    completionsCount: 0,
    nextDueDate: new Date(2026, 4, 24),
    status: overrides.status ?? 'upcoming',
    recurrenceEnded: false,
  };
}

describe('Tasks list screen', () => {
  beforeEach(() => {
    mockUseTasks.mockReset();
    mockPush.mockReset();
  });

  it('shows all tasks by default', async () => {
    mockUseTasks.mockReturnValue({
      progress: [taskProgress('t1', 'Bayar cicilan motor')],
      loading: false,
    });

    const { getByText } = await render(<TasksScreen />);

    expect(getByText('Bayar cicilan motor')).toBeTruthy();
  });

  it('switches to the upcoming tab, which includes overdue tasks', async () => {
    mockUseTasks.mockReturnValue({
      progress: [
        taskProgress('t1', 'Upcoming Task'),
        taskProgress('t2', 'Overdue Task', { status: 'overdue' }),
        taskProgress('t3', 'Completed Task', { status: 'completed' }),
      ],
      loading: false,
    });

    const { getByTestId, getByText, queryByText } = await render(<TasksScreen />);

    await fireEvent.press(getByTestId('segment-upcoming'));

    expect(getByText('Upcoming Task')).toBeTruthy();
    expect(getByText('Overdue Task')).toBeTruthy();
    expect(queryByText('Completed Task')).toBeNull();
  });

  it('switches to the completed tab', async () => {
    mockUseTasks.mockReturnValue({
      progress: [
        taskProgress('t1', 'Upcoming Task'),
        taskProgress('t2', 'Completed Task', { status: 'completed' }),
      ],
      loading: false,
    });

    const { getByTestId, getByText, queryByText } = await render(<TasksScreen />);

    await fireEvent.press(getByTestId('segment-completed'));

    expect(getByText('Completed Task')).toBeTruthy();
    expect(queryByText('Upcoming Task')).toBeNull();
  });

  it('navigates to the task when tapped', async () => {
    mockUseTasks.mockReturnValue({
      progress: [taskProgress('t1', 'Bayar cicilan motor')],
      loading: false,
    });

    const { getByTestId } = await render(<TasksScreen />);

    await fireEvent.press(getByTestId('task-item-t1'));

    expect(mockPush).toHaveBeenCalledWith({ pathname: '/tasks/[id]', params: { id: 't1' } });
  });

  it('shows an empty state when there are no tasks', async () => {
    mockUseTasks.mockReturnValue({ progress: [], loading: false });

    const { getByText } = await render(<TasksScreen />);

    expect(getByText('Belum ada tugas')).toBeTruthy();
  });
});
