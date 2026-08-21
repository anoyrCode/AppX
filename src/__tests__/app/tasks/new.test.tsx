import { fireEvent, render, waitFor } from '@testing-library/react-native';
import NewTaskScreen from '@/app/tasks/new';

const mockCreateTask = jest.fn();
const mockBack = jest.fn();

jest.mock('expo-router', () => ({
  router: { back: () => mockBack() },
}));

jest.mock('@/features/task/useTasks', () => ({
  useTasks: () => ({ createTask: mockCreateTask }),
}));

describe('New task screen', () => {
  beforeEach(() => {
    mockCreateTask.mockReset();
    mockBack.mockReset();
  });

  it('creates a task and navigates back on submit', async () => {
    const { getByTestId } = await render(<NewTaskScreen />);

    await fireEvent.changeText(getByTestId('task-form-title'), 'Bayar cicilan motor');
    await fireEvent.press(getByTestId('task-form-submit'));

    await waitFor(() =>
      expect(mockCreateTask).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Bayar cicilan motor' })
      )
    );
    expect(mockBack).toHaveBeenCalled();
  });

  it('shows an error when the title is empty', async () => {
    const { getByTestId, getByText } = await render(<NewTaskScreen />);

    await fireEvent.press(getByTestId('task-form-submit'));

    expect(getByText('Judul tugas wajib diisi')).toBeTruthy();
    expect(mockCreateTask).not.toHaveBeenCalled();
  });

  it('reveals end-date and max-occurrences fields only once a recurrence is picked', async () => {
    const { getByTestId, queryByTestId } = await render(<NewTaskScreen />);

    expect(queryByTestId('task-form-max-occurrences')).toBeNull();

    await fireEvent.press(getByTestId('task-form-recurrence-trigger'));
    await fireEvent.press(getByTestId('task-form-recurrence-option-monthly'));

    expect(getByTestId('task-form-max-occurrences')).toBeTruthy();
  });
});
