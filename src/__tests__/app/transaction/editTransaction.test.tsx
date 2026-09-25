import { Alert } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import EditTransactionScreen from '@/app/transaction/[id]';

const mockUpdateTransaction = jest.fn();
const mockRemoveTransaction = jest.fn();
const mockBack = jest.fn();

const mockSampleTransaction = {
  id: 't1',
  walletId: 'w1',
  categoryId: 'c1',
  type: 'expense' as const,
  amount: 25000,
  note: 'Kopi',
  occurredAt: new Date(2026, 7, 19),
  createdAt: new Date(2026, 7, 19),
};

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: 't1' }),
  router: { back: () => mockBack() },
}));

jest.mock('@/features/transaction/useTransactions', () => ({
  useTransactions: () => ({
    transactions: [mockSampleTransaction],
    updateTransaction: mockUpdateTransaction,
    removeTransaction: mockRemoveTransaction,
  }),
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

describe('Edit transaction screen', () => {
  beforeEach(() => {
    mockUpdateTransaction.mockReset();
    mockRemoveTransaction.mockReset();
    mockBack.mockReset();
  });

  it('pre-fills the form with the existing transaction', async () => {
    const { getByTestId } = await render(<EditTransactionScreen />);

    expect(getByTestId('transaction-form-amount').props.value).toBe('25000');
  });

  it('keeps a fractional amount as it was when saved without touching it', async () => {
    // The field used to be pre-filled with String(1500.5) = "1500.5", which
    // the money parser reads as 15005.
    const original = mockSampleTransaction.amount;
    mockSampleTransaction.amount = 1500.5;
    try {
      const { getByTestId } = await render(<EditTransactionScreen />);

      await fireEvent.press(getByTestId('transaction-form-submit'));

      await waitFor(() =>
        expect(mockUpdateTransaction).toHaveBeenCalledWith(
          't1',
          expect.objectContaining({ amount: 1500.5 })
        )
      );
    } finally {
      mockSampleTransaction.amount = original;
    }
  });

  it('updates the transaction on submit', async () => {
    const { getByTestId } = await render(<EditTransactionScreen />);

    await fireEvent.changeText(getByTestId('transaction-form-amount'), '30000');
    await fireEvent.press(getByTestId('transaction-form-submit'));

    await waitFor(() =>
      expect(mockUpdateTransaction).toHaveBeenCalledWith(
        't1',
        expect.objectContaining({ amount: 30000 })
      )
    );
  });

  it('deletes the transaction when confirmed', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, buttons) => {
      buttons?.find((button) => button.style === 'destructive')?.onPress?.();
    });

    const { getByTestId } = await render(<EditTransactionScreen />);
    await fireEvent.press(getByTestId('transaction-form-delete'));

    await waitFor(() => expect(mockRemoveTransaction).toHaveBeenCalledWith('t1'));

    alertSpy.mockRestore();
  });
});
