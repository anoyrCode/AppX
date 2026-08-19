import { Alert } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import EditBudgetScreen from '@/app/budget/[id]';

const mockUpdateBudget = jest.fn();
const mockRemoveBudget = jest.fn();
const mockBack = jest.fn();

const mockSampleProgress = {
  budget: { id: 'b1', categoryId: 'c1', month: '2026-08', amount: 600000, createdAt: new Date() },
  spent: 300000,
  remaining: 300000,
  percentUsed: 50,
  status: 'safe' as const,
};

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: 'b1', month: '2026-08' }),
  router: { back: () => mockBack() },
}));

jest.mock('@/features/budget/useBudgets', () => ({
  useBudgets: () => ({
    progress: [mockSampleProgress],
    updateBudget: mockUpdateBudget,
    removeBudget: mockRemoveBudget,
  }),
}));

jest.mock('@/features/category/useCategories', () => ({
  useCategories: () => ({
    categories: [
      {
        id: 'c1',
        name: 'Food & Drink',
        icon: 'restaurant',
        color: '#1F9D55',
        type: 'expense',
        createdAt: new Date(),
      },
    ],
  }),
}));

describe('Edit budget screen', () => {
  beforeEach(() => {
    mockUpdateBudget.mockReset();
    mockRemoveBudget.mockReset();
    mockBack.mockReset();
  });

  it('pre-fills the limit and shows the locked category', async () => {
    const { getByTestId, getByText } = await render(<EditBudgetScreen />);

    expect(getByTestId('budget-form-amount').props.value).toBe('600000');
    expect(getByText('Food & Drink')).toBeTruthy();
  });

  it('updates the limit on submit', async () => {
    const { getByTestId } = await render(<EditBudgetScreen />);

    await fireEvent.changeText(getByTestId('budget-form-amount'), '750000');
    await fireEvent.press(getByTestId('budget-form-submit'));

    await waitFor(() => expect(mockUpdateBudget).toHaveBeenCalledWith('b1', { amount: 750000 }));
  });

  it('deletes the budget when confirmed', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, buttons) => {
      buttons?.find((button) => button.style === 'destructive')?.onPress?.();
    });

    const { getByTestId } = await render(<EditBudgetScreen />);
    await fireEvent.press(getByTestId('budget-form-delete'));

    await waitFor(() => expect(mockRemoveBudget).toHaveBeenCalledWith('b1'));

    alertSpy.mockRestore();
  });
});
