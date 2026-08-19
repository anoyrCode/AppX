import { render } from '@testing-library/react-native';
import HomeScreen from '@/app/index';

describe('Home tab', () => {
  it('renders the placeholder heading', async () => {
    const { getByText } = await render(<HomeScreen />);
    expect(getByText('Home Dashboard')).toBeTruthy();
  });
});
