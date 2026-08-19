import { fireEvent, render } from '@testing-library/react-native';
import { CategoryListItem } from './CategoryListItem';
import type { Category } from '@/features/category/categoryRepository';

const sampleCategory: Category = {
  id: 'c1',
  name: 'Food & Drink',
  icon: 'restaurant',
  color: '#1F9D55',
  type: 'expense',
  createdAt: new Date(),
};

describe('CategoryListItem', () => {
  it('renders the category name', async () => {
    const { getByText } = await render(<CategoryListItem category={sampleCategory} />);

    expect(getByText('Food & Drink')).toBeTruthy();
  });

  it('calls onPress with the category when tapped', async () => {
    const onPress = jest.fn();
    const { getByTestId } = await render(
      <CategoryListItem category={sampleCategory} onPress={onPress} />
    );

    await fireEvent.press(getByTestId('category-item-c1'));

    expect(onPress).toHaveBeenCalledWith(sampleCategory);
  });
});
