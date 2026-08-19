import { render, fireEvent } from '@testing-library/react-native';
import { WalletListItem } from './WalletListItem';
import type { Wallet } from '@/features/wallet/walletRepository';

const NBSP = String.fromCharCode(160);

const sampleWallet: Wallet = {
  id: 'w1',
  name: 'BCA Main Account',
  type: 'bank',
  initialBalance: 1245650,
  createdAt: new Date(),
};

describe('WalletListItem', () => {
  it('renders wallet name and formatted balance', async () => {
    const { getByText } = await render(<WalletListItem wallet={sampleWallet} />);

    expect(getByText('BCA Main Account')).toBeTruthy();
    expect(getByText(`Rp${NBSP}1.245.650`)).toBeTruthy();
  });

  it('calls onPress with the wallet when tapped', async () => {
    const onPress = jest.fn();
    const { getByTestId } = await render(<WalletListItem wallet={sampleWallet} onPress={onPress} />);

    await fireEvent.press(getByTestId('wallet-item-w1'));

    expect(onPress).toHaveBeenCalledWith(sampleWallet);
  });
});
