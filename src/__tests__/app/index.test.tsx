import { fireEvent, render } from '@testing-library/react-native';
import { Alert } from 'react-native';
import HomeScreen from '@/app/index';

const NBSP = String.fromCharCode(160);
const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  router: { push: (...args: unknown[]) => mockPush(...args) },
}));

jest.mock('@/features/wallet/useWallets', () => ({
  useWallets: () => ({
    wallets: [
      {
        id: 'w1',
        name: 'Cash',
        type: 'cash',
        initialBalance: 500000,
        balance: 375000,
        createdAt: new Date(),
      },
    ],
    totalBalance: 375000,
    loading: false,
  }),
}));

jest.mock('@/features/transaction/useTransactions', () => ({
  useTransactions: () => ({
    transactions: [
      {
        id: 't1',
        walletId: 'w1',
        categoryId: 'c1',
        type: 'expense',
        amount: 125000,
        note: 'Kopi',
        occurredAt: new Date(),
        createdAt: new Date(),
      },
    ],
    loading: false,
  }),
}));

jest.mock('@/features/budget/useBudgets', () => ({
  useBudgets: () => ({ totalBudget: 600000, totalSpent: 300000, totalRemaining: 300000 }),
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

describe('Home dashboard', () => {
  beforeEach(() => {
    mockPush.mockReset();
  });

  it('shows the total balance from useWallets', async () => {
    const { getByText } = await render(<HomeScreen />);

    expect(getByText(`Rp${NBSP}375.000`)).toBeTruthy();
  });

  it('shows this month income and expense tiles', async () => {
    const { getByText } = await render(<HomeScreen />);

    expect(getByText('Pemasukan')).toBeTruthy();
    expect(getByText('Pengeluaran')).toBeTruthy();
  });

  it('lists recent transactions', async () => {
    const { getByText } = await render(<HomeScreen />);

    expect(getByText('Food & Drink')).toBeTruthy();
  });

  it('opens full history from the see-all link', async () => {
    const { getByTestId } = await render(<HomeScreen />);

    await fireEvent.press(getByTestId('home-see-all-transactions'));

    expect(mockPush).toHaveBeenCalledWith('/transaction');
  });

  it('opens the budget screen from the summary card', async () => {
    const { getByTestId } = await render(<HomeScreen />);

    await fireEvent.press(getByTestId('home-budget-card'));

    expect(mockPush).toHaveBeenCalledWith('/budget');
  });

  it('opens bills from the notification bell', async () => {
    const { getByTestId } = await render(<HomeScreen />);

    await fireEvent.press(getByTestId('home-bell'));

    expect(mockPush).toHaveBeenCalledWith('/bills');
  });

  it('offers the mockup’s quick actions, every one marked as not built yet', async () => {
    const { getByTestId, getAllByText } = await render(<HomeScreen />);

    expect(getByTestId('home-quick-send')).toBeTruthy();
    expect(getByTestId('home-quick-receive')).toBeTruthy();
    expect(getByTestId('home-quick-scan')).toBeTruthy();
    expect(getByTestId('home-quick-capture')).toBeTruthy();
    // Each carries its own "soon" marker, so none of them reads as a working
    // button that silently does nothing.
    expect(getAllByText('Segera')).toHaveLength(4);
  });

  it('explains rather than doing nothing when a quick action is tapped', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const { getByTestId } = await render(<HomeScreen />);

    await fireEvent.press(getByTestId('home-quick-scan'));

    expect(alertSpy).toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalledWith('/scan');
    alertSpy.mockRestore();
  });
});
