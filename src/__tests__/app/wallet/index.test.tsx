import { render } from '@testing-library/react-native';
import WalletScreen from '@/app/wallet/index';

const NBSP = String.fromCharCode(160);

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
}));

jest.mock('@/features/wallet/useWallets', () => ({
  useWallets: () => ({
    wallets: [
      { id: 'w1', name: 'Cash', type: 'cash', initialBalance: 40000, balance: 40000, createdAt: new Date() },
    ],
    loading: false,
    totalBalance: 100000,
  }),
}));

describe('Wallet list screen', () => {
  it('renders total balance and wallet items', async () => {
    const { getByText } = await render(<WalletScreen />);

    expect(getByText('Wallet')).toBeTruthy();
    expect(getByText(`Rp${NBSP}100.000`)).toBeTruthy();
    expect(getByText('Cash')).toBeTruthy();
    expect(getByText(`Rp${NBSP}40.000`)).toBeTruthy();
  });
});
