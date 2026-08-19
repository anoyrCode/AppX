import { fireEvent, render } from '@testing-library/react-native';
import BudgetScreen from '@/app/budget/index';

const NBSP = String.fromCharCode(160);
const mockUseBudgets = jest.fn();

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
}));

jest.mock('@/features/budget/useBudgets', () => ({
  useBudgets: (month: string) => mockUseBudgets(month),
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

describe('Budget list screen', () => {
  beforeEach(() => {
    mockUseBudgets.mockReset();
    mockUseBudgets.mockReturnValue({
      progress: [
        {
          budget: {
            id: 'b1',
            categoryId: 'c1',
            month: '2026-08',
            amount: 600000,
            createdAt: new Date(),
          },
          spent: 300000,
          remaining: 300000,
          percentUsed: 50,
          status: 'safe',
        },
      ],
      loading: false,
      totalBudget: 600000,
      totalSpent: 300000,
      totalRemaining: 300000,
    });
  });

  it('shows the month totals and each budgeted category', async () => {
    const { getByText, getAllByText } = await render(<BudgetScreen />);

    // The limit appears twice by design: once as the month total, once on the
    // single budgeted category.
    expect(getAllByText(`Rp${NBSP}600.000`)).toHaveLength(2);
    expect(getByText(`Terpakai Rp${NBSP}300.000`)).toBeTruthy();
    expect(getByText('Food & Drink')).toBeTruthy();
  });

  it('moves to the previous month when the back arrow is tapped', async () => {
    const { getByTestId } = await render(<BudgetScreen />);
    const initialMonth = mockUseBudgets.mock.calls[0][0];

    await fireEvent.press(getByTestId('budget-previous-month'));

    const laterMonth = mockUseBudgets.mock.calls[mockUseBudgets.mock.calls.length - 1][0];
    expect(laterMonth).not.toBe(initialMonth);
  });
});
