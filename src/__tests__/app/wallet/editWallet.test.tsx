import { Alert } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import EditWalletScreen from '@/app/wallet/[id]';

const mockUpdateWallet = jest.fn();
const mockRemoveWallet = jest.fn();
const mockBack = jest.fn();

const mockSampleWallet = {
  id: 'w1',
  name: 'Cash',
  type: 'cash' as const,
  initialBalance: 100000,
  createdAt: new Date(),
};

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: 'w1' }),
  router: { back: () => mockBack() },
}));

jest.mock('@/features/wallet/useWallets', () => ({
  useWallets: () => ({
    wallets: [mockSampleWallet],
    updateWallet: mockUpdateWallet,
    removeWallet: mockRemoveWallet,
  }),
}));

describe('Edit wallet screen', () => {
  beforeEach(() => {
    mockUpdateWallet.mockReset();
    mockRemoveWallet.mockReset();
    mockBack.mockReset();
  });

  it('pre-fills the form with existing wallet data', async () => {
    const { getByTestId } = await render(<EditWalletScreen />);

    expect(getByTestId('wallet-form-name').props.value).toBe('Cash');
    expect(getByTestId('wallet-form-balance').props.value).toBe('100000');
  });

  it('updates the wallet on submit', async () => {
    const { getByTestId } = await render(<EditWalletScreen />);

    await fireEvent.changeText(getByTestId('wallet-form-name'), 'Dompet Tunai');
    await fireEvent.press(getByTestId('wallet-form-submit'));

    await waitFor(() =>
      expect(mockUpdateWallet).toHaveBeenCalledWith('w1', {
        name: 'Dompet Tunai',
        type: 'cash',
        initialBalance: 100000,
      })
    );
  });

  it('deletes the wallet when confirmed', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, buttons) => {
      const destructiveButton = buttons?.find((button) => button.style === 'destructive');
      destructiveButton?.onPress?.();
    });

    const { getByTestId } = await render(<EditWalletScreen />);
    await fireEvent.press(getByTestId('wallet-form-delete'));

    await waitFor(() => expect(mockRemoveWallet).toHaveBeenCalledWith('w1'));

    alertSpy.mockRestore();
  });
});
