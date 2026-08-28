import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';
import { act, render, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';
import { runMigrations } from '../db/migrations';
import { Colors } from '@/constants/theme';
import { useAppSettings } from '@/features/settings/useAppSettings';
import { ThemePreferenceProvider } from './theme-preference-provider';
import { useTheme } from './use-theme';

let mockDb: BaseSQLiteDatabase<any, any>;
jest.mock('@/db/DbProvider', () => ({
  useDb: () => mockDb,
}));

jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void) => {
    require('react').useEffect(callback, [callback]);
  },
}));

jest.mock('expo-notifications', () => ({
  requestPermissionsAsync: jest.fn(() => Promise.resolve()),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve()),
  scheduleNotificationAsync: jest.fn(() => Promise.resolve('notif')),
  cancelScheduledNotificationAsync: jest.fn(() => Promise.resolve()),
  SchedulableTriggerInputTypes: { DATE: 'date' },
  AndroidImportance: { MAX: 5 },
}));

let capturedSetTheme: ((theme: 'light' | 'dark' | 'system') => Promise<void>) | null = null;

function Probe() {
  const theme = useTheme();
  const { setTheme } = useAppSettings();
  capturedSetTheme = setTheme;
  return <Text testID="probe">{theme.background}</Text>;
}

describe('ThemePreferenceProvider', () => {
  beforeEach(() => {
    const sqlite = new Database(':memory:');
    mockDb = drizzle(sqlite);
    runMigrations(mockDb);
    capturedSetTheme = null;
  });

  it('still renders the app when the stored preference cannot be read', async () => {
    // Children only mount once a preference resolves, so a failed read would
    // hold the entire app back over a question as minor as which theme to use.
    mockDb = {
      select: () => {
        throw new Error('database unavailable');
      },
    } as unknown as BaseSQLiteDatabase<any, any>;

    const { getByText } = await render(
      <ThemePreferenceProvider>
        <Text>ready</Text>
      </ThemePreferenceProvider>
    );

    await waitFor(() => expect(getByText('ready')).toBeTruthy());
  });

  it('repaints the app when the theme preference is changed from Settings', async () => {
    const { getByTestId } = await render(
      <ThemePreferenceProvider>
        <Probe />
      </ThemePreferenceProvider>
    );

    await waitFor(() => expect(getByTestId('probe')).toBeTruthy());
    expect(getByTestId('probe').props.children).toBe(Colors.light.background);

    await act(async () => {
      await capturedSetTheme?.('dark');
    });

    // Changing the stored preference has to reach useTheme(), or the toggle in
    // Settings shows "Dark" while the app carries on rendering light until the
    // next launch.
    await waitFor(() =>
      expect(getByTestId('probe').props.children).toBe(Colors.dark.background)
    );
  });
});
