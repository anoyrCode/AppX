import { fireEvent, render } from '@testing-library/react-native';
import { CategoryForm } from './CategoryForm';

describe('CategoryForm', () => {
  it('submits the trimmed name with the picked icon, colour, and type', async () => {
    const onSubmit = jest.fn();
    const { getByTestId } = await render(<CategoryForm submitLabel="Simpan" onSubmit={onSubmit} />);

    await fireEvent.changeText(getByTestId('category-form-name'), '  Kopi  ');
    await fireEvent.press(getByTestId('category-form-icon-cafe'));
    await fireEvent.press(getByTestId('category-form-color-#DC2626'));
    await fireEvent.press(getByTestId('segment-income'));
    await fireEvent.press(getByTestId('category-form-submit'));

    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Kopi',
      icon: 'cafe',
      color: '#DC2626',
      type: 'income',
    });
  });

  it('shows an error and does not submit when the name is empty', async () => {
    const onSubmit = jest.fn();
    const { getByTestId, getByText } = await render(
      <CategoryForm submitLabel="Simpan" onSubmit={onSubmit} />
    );

    await fireEvent.press(getByTestId('category-form-submit'));

    expect(getByText('Nama kategori wajib diisi')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('pre-fills from initialValues and calls onDelete', async () => {
    const onDelete = jest.fn();
    const { getByTestId } = await render(
      <CategoryForm
        initialValues={{ name: 'Transport', icon: 'car', color: '#F59E0B', type: 'expense' }}
        submitLabel="Update"
        onSubmit={jest.fn()}
        onDelete={onDelete}
      />
    );

    expect(getByTestId('category-form-name').props.value).toBe('Transport');
    await fireEvent.press(getByTestId('category-form-delete'));

    expect(onDelete).toHaveBeenCalled();
  });
});
