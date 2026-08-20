import { fireEvent, render } from '@testing-library/react-native';
import GoalsScreen from '@/app/goals/index';

const NBSP = String.fromCharCode(160);
const mockUseGoals = jest.fn();

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
}));

jest.mock('@/features/goal/useGoals', () => ({
  useGoals: () => mockUseGoals(),
}));

describe('Goals list screen', () => {
  beforeEach(() => {
    mockUseGoals.mockReset();
    mockUseGoals.mockReturnValue({
      progress: [
        {
          goal: {
            id: 'g1',
            name: 'Emergency Fund',
            targetAmount: 3000000,
            targetDate: new Date(2026, 11, 31),
            priority: 'high',
            createdAt: new Date(),
          },
          saved: 1250000,
          remaining: 1750000,
          percentUsed: 42,
          status: 'in_progress',
        },
      ],
      loading: false,
    });
  });

  it('shows each goal with its saved amount and progress', async () => {
    const { getByText } = await render(<GoalsScreen />);

    expect(getByText('Emergency Fund')).toBeTruthy();
    expect(getByText(`Rp${NBSP}1.250.000`)).toBeTruthy();
    expect(getByText('42%')).toBeTruthy();
  });

  it('shows an achieved badge once the target is reached', async () => {
    mockUseGoals.mockReturnValue({
      progress: [
        {
          goal: {
            id: 'g2',
            name: 'New Laptop',
            targetAmount: 500000,
            targetDate: null,
            priority: 'medium',
            createdAt: new Date(),
          },
          saved: 500000,
          remaining: 0,
          percentUsed: 100,
          status: 'achieved',
        },
      ],
      loading: false,
    });

    const { getByText } = await render(<GoalsScreen />);

    expect(getByText('Tercapai')).toBeTruthy();
  });

  it('navigates to the goal when tapped', async () => {
    const { getByTestId } = await render(<GoalsScreen />);
    const { router } = require('expo-router');

    await fireEvent.press(getByTestId('goal-item-g1'));

    expect(router.push).toHaveBeenCalledWith({ pathname: '/goals/[id]', params: { id: 'g1' } });
  });
});
