import { fireEvent, render } from '@testing-library/react-native';
import CategoryScreen from '@/app/category/index';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
}));

const mockCategories = [
  { id: 'c1', name: 'Food & Drink', icon: 'restaurant', color: '#1F9D55', type: 'expense', createdAt: new Date() },
  { id: 'c2', name: 'Gaji', icon: 'wallet', color: '#1F9D55', type: 'income', createdAt: new Date() },
];

jest.mock('@/features/category/useCategories', () => ({
  useCategories: () => ({
    categories: mockCategories,
    loading: false,
    byType: (type: string) => mockCategories.filter((category) => category.type === type),
  }),
}));

describe('Category list screen', () => {
  it('shows expense categories by default', async () => {
    const { getByText, queryByText } = await render(<CategoryScreen />);

    expect(getByText('Food & Drink')).toBeTruthy();
    expect(queryByText('Gaji')).toBeNull();
  });

  it('switches to income categories when the Income segment is tapped', async () => {
    const { getByTestId, getByText, queryByText } = await render(<CategoryScreen />);

    await fireEvent.press(getByTestId('segment-income'));

    expect(getByText('Gaji')).toBeTruthy();
    expect(queryByText('Food & Drink')).toBeNull();
  });
});
