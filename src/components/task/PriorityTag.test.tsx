import { render } from '@testing-library/react-native';
import { PriorityTag } from './PriorityTag';

describe('PriorityTag', () => {
  it('shows the Indonesian label for each priority level', async () => {
    const { getByText, rerender } = await render(<PriorityTag priority="high" />);
    expect(getByText('High')).toBeTruthy();

    await rerender(<PriorityTag priority="medium" />);
    expect(getByText('Medium')).toBeTruthy();

    await rerender(<PriorityTag priority="low" />);
    expect(getByText('Low')).toBeTruthy();
  });
});
