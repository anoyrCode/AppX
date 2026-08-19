import { render, fireEvent } from '@testing-library/react-native';
import { WalletForm } from './WalletForm';

describe('WalletForm', () => {
  it('submits trimmed name, selected type, and numeric balance', async () => {
    const onSubmit = jest.fn();
    const { getByTestId } = await render(<WalletForm submitLabel="Simpan" onSubmit={onSubmit} />);

    await fireEvent.changeText(getByTestId('wallet-form-name'), '  Cash  ');
    await fireEvent.press(getByTestId('wallet-form-type-bank'));
    await fireEvent.changeText(getByTestId('wallet-form-balance'), '150000');
    await fireEvent.press(getByTestId('wallet-form-submit'));

    expect(onSubmit).toHaveBeenCalledWith({ name: 'Cash', type: 'bank', initialBalance: 150000 });
  });

  it('shows an error and does not submit when name is empty', async () => {
    const onSubmit = jest.fn();
    const { getByTestId, getByText } = await render(<WalletForm submitLabel="Simpan" onSubmit={onSubmit} />);

    await fireEvent.press(getByTestId('wallet-form-submit'));

    expect(getByText('Nama wallet wajib diisi')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('pre-fills fields from initialValues and calls onDelete', async () => {
    const onSubmit = jest.fn();
    const onDelete = jest.fn();
    const { getByTestId } = await render(
      <WalletForm
        initialValues={{ name: 'BCA', type: 'bank', initialBalance: '500000' }}
        submitLabel="Update"
        onSubmit={onSubmit}
        onDelete={onDelete}
      />
    );

    expect(getByTestId('wallet-form-name').props.value).toBe('BCA');
    await fireEvent.press(getByTestId('wallet-form-delete'));

    expect(onDelete).toHaveBeenCalled();
  });
});
