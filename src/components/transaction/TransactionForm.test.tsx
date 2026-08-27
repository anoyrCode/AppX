import { fireEvent, render } from '@testing-library/react-native';
import { TransactionForm } from './TransactionForm';

const wallets = [
  { id: 'w1', label: 'Cash' },
  { id: 'w2', label: 'BCA' },
];

const categories = [
  { id: 'c1', label: 'Food & Drink', color: '#1F9D55', type: 'expense' as const },
  { id: 'c2', label: 'Gaji', color: '#2563EB', type: 'income' as const },
];

describe('TransactionForm', () => {
  it('submits the entered amount with the picked wallet and category', async () => {
    const onSubmit = jest.fn();
    const { getByTestId } = await render(
      <TransactionForm
        wallets={wallets}
        categories={categories}
        submitLabel="Simpan"
        onSubmit={onSubmit}
      />
    );

    await fireEvent.changeText(getByTestId('transaction-form-amount'), '25000');
    await fireEvent.press(getByTestId('transaction-form-category-trigger'));
    await fireEvent.press(getByTestId('transaction-form-category-option-c1'));
    await fireEvent.press(getByTestId('transaction-form-wallet-trigger'));
    await fireEvent.press(getByTestId('transaction-form-wallet-option-w1'));
    await fireEvent.press(getByTestId('transaction-form-submit'));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 25000,
        type: 'expense',
        categoryId: 'c1',
        walletId: 'w1',
      })
    );
  });

  it('reads a dot-grouped amount the way it is displayed back to the user', async () => {
    // formatCurrency shows 25000 as "Rp 25.000", so typing "25.000" must not
    // be read as twenty-five rupiah — that would pass the "> 0" check and be
    // saved silently, off by a factor of a thousand.
    const onSubmit = jest.fn();
    const { getByTestId } = await render(
      <TransactionForm
        wallets={wallets}
        categories={categories}
        submitLabel="Simpan"
        onSubmit={onSubmit}
      />
    );

    await fireEvent.changeText(getByTestId('transaction-form-amount'), '25.000');
    await fireEvent.press(getByTestId('transaction-form-category-trigger'));
    await fireEvent.press(getByTestId('transaction-form-category-option-c1'));
    await fireEvent.press(getByTestId('transaction-form-wallet-trigger'));
    await fireEvent.press(getByTestId('transaction-form-wallet-option-w1'));
    await fireEvent.press(getByTestId('transaction-form-submit'));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ amount: 25000 }));
  });

  it('only offers categories matching the selected type', async () => {
    const { getByTestId, queryByTestId } = await render(
      <TransactionForm
        wallets={wallets}
        categories={categories}
        submitLabel="Simpan"
        onSubmit={jest.fn()}
      />
    );

    await fireEvent.press(getByTestId('transaction-form-category-trigger'));

    expect(getByTestId('transaction-form-category-option-c1')).toBeTruthy();
    expect(queryByTestId('transaction-form-category-option-c2')).toBeNull();
  });

  it('rejects a zero amount', async () => {
    const onSubmit = jest.fn();
    const { getByTestId, getByText } = await render(
      <TransactionForm
        wallets={wallets}
        categories={categories}
        submitLabel="Simpan"
        onSubmit={onSubmit}
      />
    );

    await fireEvent.press(getByTestId('transaction-form-submit'));

    expect(getByText('Jumlah harus lebih dari 0')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('requires a category and a wallet', async () => {
    const onSubmit = jest.fn();
    const { getByTestId, getByText } = await render(
      <TransactionForm
        wallets={wallets}
        categories={categories}
        submitLabel="Simpan"
        onSubmit={onSubmit}
      />
    );

    await fireEvent.changeText(getByTestId('transaction-form-amount'), '25000');
    await fireEvent.press(getByTestId('transaction-form-submit'));

    expect(getByText('Pilih kategori dulu')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('pre-fills from initialValues and calls onDelete', async () => {
    const onDelete = jest.fn();
    const { getByTestId, getByText } = await render(
      <TransactionForm
        wallets={wallets}
        categories={categories}
        initialValues={{
          amount: '30000',
          type: 'expense',
          categoryId: 'c1',
          walletId: 'w1',
          note: 'Kopi',
          occurredAt: new Date(2026, 7, 19),
        }}
        submitLabel="Update"
        onSubmit={jest.fn()}
        onDelete={onDelete}
      />
    );

    expect(getByTestId('transaction-form-amount').props.value).toBe('30000');
    expect(getByText('Food & Drink')).toBeTruthy();

    await fireEvent.press(getByTestId('transaction-form-delete'));
    expect(onDelete).toHaveBeenCalled();
  });
});
