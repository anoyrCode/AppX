import { fireEvent, render } from '@testing-library/react-native';
import SettingsScreen from '@/app/settings';

const mockPush = jest.fn();

jest.mock('expo-router', () => ({
  router: { push: (...args: unknown[]) => mockPush(...args) },
}));

describe('Settings screen', () => {
  beforeEach(() => {
    mockPush.mockReset();
  });

  it('opens transaction history', async () => {
    const { getByTestId } = await render(<SettingsScreen />);

    await fireEvent.press(getByTestId('settings-transaction-link'));

    expect(mockPush).toHaveBeenCalledWith('/transaction');
  });

  it('opens category management', async () => {
    const { getByTestId } = await render(<SettingsScreen />);

    await fireEvent.press(getByTestId('settings-category-link'));

    expect(mockPush).toHaveBeenCalledWith('/category');
  });

  it('opens goals', async () => {
    const { getByTestId } = await render(<SettingsScreen />);

    await fireEvent.press(getByTestId('settings-goals-link'));

    expect(mockPush).toHaveBeenCalledWith('/goals');
  });

  it('opens bills', async () => {
    const { getByTestId } = await render(<SettingsScreen />);

    await fireEvent.press(getByTestId('settings-bills-link'));

    expect(mockPush).toHaveBeenCalledWith('/bills');
  });

  it('opens reports', async () => {
    const { getByTestId } = await render(<SettingsScreen />);

    await fireEvent.press(getByTestId('settings-reports-link'));

    expect(mockPush).toHaveBeenCalledWith('/reports');
  });

  it('opens tasks', async () => {
    const { getByTestId } = await render(<SettingsScreen />);

    await fireEvent.press(getByTestId('settings-tasks-link'));

    expect(mockPush).toHaveBeenCalledWith('/tasks');
  });
});
