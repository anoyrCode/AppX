import { render } from '@testing-library/react-native';
import TransactionHistoryScreen from '@/app/transaction/index';

const NBSP = String.fromCharCode(160);

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
}));

jest.mock('@/features/transaction/useTransactions', () => ({
  useTransactions: () => ({
    transactions: [
      {
        id: 't1',
        walletId: 'w1',
        categoryId: 'c1',
        type: 'expense',
        amount: 25000,
        note: 'Kopi',
        occurredAt: new Date(2026, 7, 19),
        createdAt: new Date(2026, 7, 19),
      },
    ],
    loading: false,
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

describe('Transaction history screen', () => {
  it('lists recorded transactions with their category and amount', async () => {
    const { getByText } = await render(<TransactionHistoryScreen />);

    expect(getByText('Food & Drink')).toBeTruthy();
    expect(getByText(`-Rp${NBSP}25.000`)).toBeTruthy();
  });
});
