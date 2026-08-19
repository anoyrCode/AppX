import { fireEvent, render, waitFor } from '@testing-library/react-native';
import NewWalletScreen from '@/app/wallet/new';

const mockCreateWallet = jest.fn();
const mockBack = jest.fn();

jest.mock('@/features/wallet/useWallets', () => ({
  useWallets: () => ({ createWallet: mockCreateWallet }),
}));

jest.mock('expo-router', () => ({
  router: { back: () => mockBack() },
}));

describe('New wallet screen', () => {
  beforeEach(() => {
    mockCreateWallet.mockReset();
    mockBack.mockReset();
  });

  it('creates a wallet and navigates back on submit', async () => {
    const { getByTestId } = await render(<NewWalletScreen />);

    await fireEvent.changeText(getByTestId('wallet-form-name'), 'Cash');
    await fireEvent.changeText(getByTestId('wallet-form-balance'), '50000');
    await fireEvent.press(getByTestId('wallet-form-submit'));

    await waitFor(() =>
      expect(mockCreateWallet).toHaveBeenCalledWith({ name: 'Cash', type: 'cash', initialBalance: 50000 })
    );
    await waitFor(() => expect(mockBack).toHaveBeenCalled());
  });
});
