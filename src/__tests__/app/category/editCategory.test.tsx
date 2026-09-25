import { Alert } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import EditCategoryScreen from '@/app/category/[id]';

const mockUpdateCategory = jest.fn();
const mockRemoveCategory = jest.fn();
const mockBack = jest.fn();

const mockSampleCategory = {
  id: 'c1',
  name: 'Transport',
  icon: 'car',
  color: '#F59E0B',
  type: 'expense' as const,
  createdAt: new Date(),
};

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: 'c1' }),
  router: { back: () => mockBack() },
}));

jest.mock('@/features/category/useCategories', () => ({
  useCategories: () => ({
    categories: [mockSampleCategory],
    updateCategory: mockUpdateCategory,
    removeCategory: mockRemoveCategory,
  }),
}));

describe('Edit category screen', () => {
  beforeEach(() => {
    mockUpdateCategory.mockReset();
    mockRemoveCategory.mockReset();
    mockBack.mockReset();
  });

  it('pre-fills the form with the existing category', async () => {
    const { getByTestId } = await render(<EditCategoryScreen />);

    expect(getByTestId('category-form-name').props.value).toBe('Transport');
  });

  it('updates the category on submit', async () => {
    const { getByTestId } = await render(<EditCategoryScreen />);

    await fireEvent.changeText(getByTestId('category-form-name'), 'Transportasi');
    await fireEvent.press(getByTestId('category-form-submit'));

    await waitFor(() =>
      expect(mockUpdateCategory).toHaveBeenCalledWith('c1', {
        name: 'Transportasi',
        icon: 'car',
        color: '#F59E0B',
        type: 'expense',
      })
    );
  });

  it('explains a refused change and stays on the screen', async () => {
    // The hook refuses switching the type of a category that is still in use.
    const message = 'Tipe kategori ini tidak bisa diubah karena masih dipakai transaksi atau budget.';
    mockUpdateCategory.mockRejectedValueOnce(new Error(message));
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

    const { getByTestId } = await render(<EditCategoryScreen />);
    await fireEvent.press(getByTestId('category-form-submit'));

    await waitFor(() => expect(alertSpy).toHaveBeenCalledWith('Tidak bisa disimpan', message));
    expect(mockBack).not.toHaveBeenCalled();

    alertSpy.mockRestore();
  });

  it('deletes the category when confirmed', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, buttons) => {
      buttons?.find((button) => button.style === 'destructive')?.onPress?.();
    });

    const { getByTestId } = await render(<EditCategoryScreen />);
    await fireEvent.press(getByTestId('category-form-delete'));

    await waitFor(() => expect(mockRemoveCategory).toHaveBeenCalledWith('c1'));

    alertSpy.mockRestore();
  });
});
