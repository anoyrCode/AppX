import { fireEvent, render } from '@testing-library/react-native';
import { BudgetForm } from './BudgetForm';

const categories = [
  { id: 'c1', label: 'Food & Drink', color: '#1F9D55' },
  { id: 'c2', label: 'Transport', color: '#F59E0B' },
];

describe('BudgetForm', () => {
  it('submits the picked category with the entered limit', async () => {
    const onSubmit = jest.fn();
    const { getByTestId } = await render(
      <BudgetForm categories={categories} submitLabel="Simpan" onSubmit={onSubmit} />
    );

    await fireEvent.press(getByTestId('budget-form-category-trigger'));
    await fireEvent.press(getByTestId('budget-form-category-option-c2'));
    await fireEvent.changeText(getByTestId('budget-form-amount'), '300000');
    await fireEvent.press(getByTestId('budget-form-submit'));

    expect(onSubmit).toHaveBeenCalledWith({ categoryId: 'c2', amount: 300000 });
  });

  it('requires a category', async () => {
    const onSubmit = jest.fn();
    const { getByTestId, getByText } = await render(
      <BudgetForm categories={categories} submitLabel="Simpan" onSubmit={onSubmit} />
    );

    await fireEvent.changeText(getByTestId('budget-form-amount'), '300000');
    await fireEvent.press(getByTestId('budget-form-submit'));

    expect(getByText('Pilih kategori dulu')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects a limit of zero', async () => {
    const onSubmit = jest.fn();
    const { getByTestId, getByText } = await render(
      <BudgetForm categories={categories} submitLabel="Simpan" onSubmit={onSubmit} />
    );

    await fireEvent.press(getByTestId('budget-form-category-trigger'));
    await fireEvent.press(getByTestId('budget-form-category-option-c1'));
    await fireEvent.press(getByTestId('budget-form-submit'));

    expect(getByText('Limit harus lebih dari 0')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('locks the category when editing an existing budget', async () => {
    const { queryByTestId, getByTestId } = await render(
      <BudgetForm
        categories={categories}
        initialValues={{ categoryId: 'c1', amount: '600000' }}
        lockCategory
        submitLabel="Update"
        onSubmit={jest.fn()}
        onDelete={jest.fn()}
      />
    );

    expect(queryByTestId('budget-form-category-trigger')).toBeNull();
    expect(getByTestId('budget-form-amount').props.value).toBe('600000');
  });
});
