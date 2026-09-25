import { Alert } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import EditGoalScreen from '@/app/goals/[id]';

const mockUpdateGoal = jest.fn();
const mockRemoveGoal = jest.fn();
const mockAddAllocation = jest.fn();
const mockBack = jest.fn();

const mockSampleProgress = {
  goal: {
    id: 'g1',
    name: 'Emergency Fund',
    targetAmount: 3000000,
    targetDate: null,
    priority: 'high' as const,
    createdAt: new Date(),
  },
  saved: 1250000,
  remaining: 1750000,
  percentUsed: 42,
  status: 'in_progress' as const,
};

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: 'g1' }),
  router: { back: () => mockBack() },
}));

jest.mock('@/features/goal/useGoals', () => ({
  useGoals: () => ({
    progress: [mockSampleProgress],
    updateGoal: mockUpdateGoal,
    removeGoal: mockRemoveGoal,
    addAllocation: mockAddAllocation,
  }),
}));

describe('Edit goal screen', () => {
  beforeEach(() => {
    mockUpdateGoal.mockReset();
    mockRemoveGoal.mockReset();
    mockAddAllocation.mockReset();
    mockBack.mockReset();
  });

  it('pre-fills the goal fields', async () => {
    const { getByTestId } = await render(<EditGoalScreen />);

    expect(getByTestId('goal-form-name').props.value).toBe('Emergency Fund');
    expect(getByTestId('goal-form-amount').props.value).toBe('3000000');
  });

  it('updates the goal on submit', async () => {
    const { getByTestId } = await render(<EditGoalScreen />);

    await fireEvent.changeText(getByTestId('goal-form-name'), 'Dana Darurat');
    await fireEvent.press(getByTestId('goal-form-submit'));

    await waitFor(() =>
      expect(mockUpdateGoal).toHaveBeenCalledWith('g1', expect.objectContaining({ name: 'Dana Darurat' }))
    );
  });

  it('deletes the goal when confirmed', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, buttons) => {
      buttons?.find((button) => button.style === 'destructive')?.onPress?.();
    });

    const { getByTestId } = await render(<EditGoalScreen />);
    await fireEvent.press(getByTestId('goal-form-delete'));

    await waitFor(() => expect(mockRemoveGoal).toHaveBeenCalledWith('g1'));

    alertSpy.mockRestore();
  });

  it('contributes to the goal', async () => {
    const { getByTestId } = await render(<EditGoalScreen />);

    await fireEvent.changeText(getByTestId('goal-allocation-amount'), '100000');
    await fireEvent.press(getByTestId('goal-allocation-submit'));

    await waitFor(() => expect(mockAddAllocation).toHaveBeenCalledWith('g1', 100000));
  });

  it('records a single contribution when "Setor Dana" is tapped twice', async () => {
    // Still saving when the second tap lands, so the field has not been
    // cleared yet and the second tap carries the same amount.
    const pendingSaves: (() => void)[] = [];
    mockAddAllocation.mockImplementation(
      () => new Promise<void>((resolve) => pendingSaves.push(resolve))
    );
    const { getByTestId } = await render(<EditGoalScreen />);

    await fireEvent.changeText(getByTestId('goal-allocation-amount'), '100000');
    // fireEvent resolves only once the handler's own promise does, so the taps
    // are not awaited while their save is being held open.
    const firstTap = fireEvent.press(getByTestId('goal-allocation-submit'));
    await waitFor(() => expect(pendingSaves).toHaveLength(1));
    const secondTap = fireEvent.press(getByTestId('goal-allocation-submit'));
    await Promise.race([secondTap, new Promise((resolve) => setTimeout(resolve, 50))]);
    const calls = mockAddAllocation.mock.calls.length;

    await act(async () => {
      pendingSaves.forEach((finish) => finish());
    });
    await Promise.all([firstTap, secondTap]);

    expect(calls).toBe(1);
  });

  it('withdraws from the goal as a negative amount', async () => {
    const { getByTestId } = await render(<EditGoalScreen />);

    await fireEvent.press(getByTestId('segment-withdraw'));
    await fireEvent.changeText(getByTestId('goal-allocation-amount'), '50000');
    await fireEvent.press(getByTestId('goal-allocation-submit'));

    await waitFor(() => expect(mockAddAllocation).toHaveBeenCalledWith('g1', -50000));
  });

  it('shows an error when the hook rejects the withdrawal', async () => {
    mockAddAllocation.mockRejectedValueOnce(new Error('Jumlah tarik melebihi saldo tersimpan goal ini'));
    const { getByTestId, getByText } = await render(<EditGoalScreen />);

    await fireEvent.press(getByTestId('segment-withdraw'));
    await fireEvent.changeText(getByTestId('goal-allocation-amount'), '9999999');
    await fireEvent.press(getByTestId('goal-allocation-submit'));

    await waitFor(() => expect(getByText('Jumlah tarik melebihi saldo tersimpan goal ini')).toBeTruthy());
  });
});
