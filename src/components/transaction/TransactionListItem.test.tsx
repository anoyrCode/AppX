import { fireEvent, render } from '@testing-library/react-native';
import { Colors } from '@/constants/theme';
import { TransactionListItem } from './TransactionListItem';

// useTheme() only runs when the component's function body actually executes,
// so counting calls to it is a reliable proxy for "did this row re-render",
// without reaching into React internals or asserting on render timing.
const mockUseTheme = jest.fn(() => Colors.light);
jest.mock('@/hooks/use-theme', () => ({
  useTheme: () => mockUseTheme(),
}));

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

  it('skips re-rendering when its props have not actually changed', async () => {
    // Every row in every list was re-rendering on any unrelated screen state
    // change — a filter tap, focus refresh — because renderItem is defined
    // inline in FlatList/SectionList screens. Memoizing the row is what makes
    // that cheap: with equal props, React bails out before the currency and
    // date are reformatted for a row whose data never moved.
    mockUseTheme.mockClear();
    const onPress = jest.fn();
    const props = {
      transaction: sampleTransaction,
      categoryName: 'Food & Drink',
      categoryColor: '#1F9D55',
      categoryIcon: 'restaurant',
      walletName: 'Cash',
      onPress,
    };

    const { rerender } = await render(<TransactionListItem {...props} />);
    // Mount itself can invoke the body more than once (React's dev-mode
    // double-render for purity checks), so the baseline is whatever mount
    // produced — what matters is whether it changes from here.
    const afterMount = mockUseTheme.mock.calls.length;

    // A fresh but shallow-equal props object, as FlatList's inline renderItem
    // produces on every parent re-render.
    await rerender(<TransactionListItem {...{ ...props }} />);
    expect(mockUseTheme.mock.calls.length).toBe(afterMount);

    // A real change must still go through.
    await rerender(<TransactionListItem {...props} categoryName="Transport" />);
    expect(mockUseTheme.mock.calls.length).toBeGreaterThan(afterMount);
  });
});