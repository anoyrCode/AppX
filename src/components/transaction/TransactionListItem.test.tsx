import { fireEvent, render } from '@testing-library/react-native';
import { TransactionListItem } from './TransactionListItem';

const NBSP = String.fromCharCode(160);

const sampleTransaction = {
  id: 't1',
  walletId: 'w1',
  categoryId: 'c1',
  type: 'expense' as const,
  amount: 25000,
  note: 'Kopi pagi',
  occurredAt: new Date(2026, 7, 19),
  createdAt: new Date(2026, 7, 19),
};

describe('TransactionListItem', () => {
  it('renders the category name, note, and a signed amount', async () => {
    const { getByText } = await render(
      <TransactionListItem
        transaction={sampleTransaction}
        categoryName="Food & Drink"
        categoryColor="#1F9D55"
        categoryIcon="restaurant"
        walletName="Cash"
      />
    );

    expect(getByText('Food & Drink')).toBeTruthy();
    expect(getByText(`-Rp${NBSP}25.000`)).toBeTruthy();
  });

  it('calls onPress with the transaction when tapped', async () => {
    const onPress = jest.fn();
    const { getByTestId } = await render(
      <TransactionListItem
        transaction={sampleTransaction}
        categoryName="Food & Drink"
        categoryColor="#1F9D55"
        categoryIcon="restaurant"
        walletName="Cash"
        onPress={onPress}
      />
    );

    await fireEvent.press(getByTestId('transaction-item-t1'));

    expect(onPress).toHaveBeenCalledWith(sampleTransaction);
  });
});
