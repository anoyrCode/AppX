import { fireEvent, render, waitFor } from '@testing-library/react-native';
import AddTransactionScreen from '@/app/add';

const mockCreateTransaction = jest.fn();
const mockBack = jest.fn();

jest.mock('expo-router', () => ({
  router: { back: () => mockBack() },
}));

jest.mock('@/features/transaction/useTransactions', () => ({
  useTransactions: () => ({ createTransaction: mockCreateTransaction }),
}));

jest.mock('@/features/wallet/useWallets', () => ({
  useWallets: () => ({
    wallets: [
      { id: 'w1', name: 'Cash', type: 'cash', initialBalance: 0, balance: 0, createdAt: new Date() },
    ],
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

describe('Add transaction screen', () => {
  beforeEach(() => {
    mockCreateTransaction.mockReset();
    mockBack.mockReset();
  });

  it('records the transaction and navigates back', async () => {
    const { getByTestId } = await render(<AddTransactionScreen />);

    await fireEvent.changeText(getByTestId('transaction-form-amount'), '25000');
    await fireEvent.press(getByTestId('transaction-form-category-trigger'));
    await fireEvent.press(getByTestId('transaction-form-category-option-c1'));
    await fireEvent.press(getByTestId('transaction-form-wallet-trigger'));
    await fireEvent.press(getByTestId('transaction-form-wallet-option-w1'));
    await fireEvent.press(getByTestId('transaction-form-submit'));

    await waitFor(() =>
      expect(mockCreateTransaction).toHaveBeenCalledWith(
        expect.objectContaining({ amount: 25000, categoryId: 'c1', walletId: 'w1' })
      )
    );
  });
});
