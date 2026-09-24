import { Alert } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import SettingsScreen from '@/app/settings';

const mockPush = jest.fn();
const mockUseAppSettings = jest.fn();
const mockExportDataToFile = jest.fn();
const mockBuildExportSnapshot = jest.fn();
const mockPickAndImportFile = jest.fn();
const mockResetOnboarding = jest.fn(() => Promise.resolve());

jest.mock('expo-router', () => ({
  router: { push: (...args: unknown[]) => mockPush(...args) },
}));

jest.mock('@/db/DbProvider', () => ({
  useDb: () => ({}),
}));

jest.mock('@/features/settings/useAppSettings', () => ({
  useAppSettings: () => mockUseAppSettings(),
}));

jest.mock('@/features/settings/exportData', () => ({
  buildExportSnapshot: (...args: unknown[]) => mockBuildExportSnapshot(...args),
  exportDataToFile: (...args: unknown[]) => mockExportDataToFile(...args),
}));

jest.mock('@/features/settings/importData', () => ({
  pickAndImportFile: (...args: unknown[]) => mockPickAndImportFile(...args),
}));

const mockDeviceHasScreenLock = jest.fn((..._args: unknown[]) => Promise.resolve(true));
jest.mock('@/features/security/deviceAuth', () => ({
  deviceHasScreenLock: (...args: unknown[]) => mockDeviceHasScreenLock(...args),
}));

describe('Settings screen', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockUseAppSettings.mockReset();
    mockExportDataToFile.mockReset();
    mockBuildExportSnapshot.mockReset();
    mockPickAndImportFile.mockReset();
    mockResetOnboarding.mockClear();
    mockUseAppSettings.mockReturnValue({
      settings: { id: 'singleton', theme: 'system', remindersEnabled: true },
      loading: false,
      setTheme: jest.fn(),
      setRemindersEnabled: jest.fn(),
      resetOnboarding: mockResetOnboarding,
    });
    mockBuildExportSnapshot.mockResolvedValue({ version: 1, exportedAt: '', data: {} });
    mockExportDataToFile.mockResolvedValue(undefined);
  });

  it('scrolls, and keeps its last row clear of the tab bar', async () => {
    // Screen is a plain flex container, so a screen that outgrows the viewport
    // needs its own scroll view. Settings grew past one screenful when the
    // preferences, notifications and data sections were added above the menu,
    // leaving the bottom rows unreachable and the last one under the tab bar.
    const { getByTestId } = await render(<SettingsScreen />);

    const scroll = getByTestId('settings-scroll');
    expect(scroll.props.contentContainerStyle).toEqual(
      expect.arrayContaining([expect.objectContaining({ paddingBottom: expect.any(Number) })])
    );
  });

  it('replays onboarding on request', async () => {
    const { getByTestId } = await render(<SettingsScreen />);

    await fireEvent.press(getByTestId('settings-replay-onboarding'));

    await waitFor(() => expect(mockResetOnboarding).toHaveBeenCalledTimes(1));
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

  it('shows static currency and language info rows', async () => {
    const { getByText } = await render(<SettingsScreen />);

    expect(getByText('IDR - Indonesian Rupiah')).toBeTruthy();
    expect(getByText('Bahasa Indonesia')).toBeTruthy();
  });

  it('changes the theme via the segmented control', async () => {
    const setTheme = jest.fn();
    mockUseAppSettings.mockReturnValue({
      settings: { id: 'singleton', theme: 'system', remindersEnabled: true },
      loading: false,
      setTheme,
      setRemindersEnabled: jest.fn(),
    });

    const { getByTestId } = await render(<SettingsScreen />);
    await fireEvent.press(getByTestId('segment-dark'));

    expect(setTheme).toHaveBeenCalledWith('dark');
  });

  it('toggles reminders', async () => {
    const setRemindersEnabled = jest.fn();
    mockUseAppSettings.mockReturnValue({
      settings: { id: 'singleton', theme: 'system', remindersEnabled: true },
      loading: false,
      setTheme: jest.fn(),
      setRemindersEnabled,
    });

    const { getByTestId } = await render(<SettingsScreen />);
    await fireEvent(getByTestId('settings-reminders-switch'), 'valueChange', false);

    expect(setRemindersEnabled).toHaveBeenCalledWith(false);
  });

  it('exports data when the export button is pressed', async () => {
    const { getByTestId } = await render(<SettingsScreen />);

    await fireEvent.press(getByTestId('settings-export-button'));

    await waitFor(() => expect(mockExportDataToFile).toHaveBeenCalledTimes(1));
  });

  it('imports data with a confirmation prompt', async () => {
    mockPickAndImportFile.mockResolvedValue({ imported: true });
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, buttons) => {
      buttons?.find((button) => button.style === 'destructive')?.onPress?.();
    });

    const { getByTestId } = await render(<SettingsScreen />);
    await fireEvent.press(getByTestId('settings-import-button'));

    await waitFor(() => expect(mockPickAndImportFile).toHaveBeenCalledTimes(1));
    alertSpy.mockRestore();
  });

  it('does not import when the confirmation is cancelled', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, buttons) => {
      buttons?.find((button) => button.style === 'cancel')?.onPress?.();
    });

    const { getByTestId } = await render(<SettingsScreen />);
    await fireEvent.press(getByTestId('settings-import-button'));

    expect(mockPickAndImportFile).not.toHaveBeenCalled();
    alertSpy.mockRestore();
  });
});

describe('Settings screen automatic backup row', () => {
  const mockSetAutoBackupEnabled = jest.fn(() => Promise.resolve());

  function renderWith(overrides: Record<string, unknown>) {
    mockUseAppSettings.mockReturnValue({
      settings: {
        id: 'singleton',
        theme: 'system',
        remindersEnabled: true,
        onboardingCompleted: true,
        autoBackupUri: null,
        lastBackupAt: null,
        ...overrides,
      },
      loading: false,
      setTheme: jest.fn(),
      setRemindersEnabled: jest.fn(),
      setAutoBackupEnabled: mockSetAutoBackupEnabled,
      resetOnboarding: mockResetOnboarding,
    });
    return render(<SettingsScreen />);
  }

  beforeEach(() => {
    mockSetAutoBackupEnabled.mockClear();
    mockUseAppSettings.mockReset();
  });

  it('shows automatic backup as off until a folder is granted', async () => {
    const { getByTestId } = await renderWith({ autoBackupUri: null });

    expect(getByTestId('settings-auto-backup-switch').props.value).toBe(false);
  });

  it('asks for a folder when the switch is turned on', async () => {
    const { getByTestId } = await renderWith({ autoBackupUri: null });

    fireEvent(getByTestId('settings-auto-backup-switch'), 'valueChange', true);

    await waitFor(() => expect(mockSetAutoBackupEnabled).toHaveBeenCalledWith(true));
  });

  it('turns the feature off again from the same switch', async () => {
    const { getByTestId } = await renderWith({ autoBackupUri: 'content://example/tree/x' });

    expect(getByTestId('settings-auto-backup-switch').props.value).toBe(true);
    fireEvent(getByTestId('settings-auto-backup-switch'), 'valueChange', false);

    await waitFor(() => expect(mockSetAutoBackupEnabled).toHaveBeenCalledWith(false));
  });

  it('reports when the last backup actually ran', async () => {
    const { getByText } = await renderWith({
      autoBackupUri: 'content://example/tree/x',
      lastBackupAt: new Date(2026, 8, 1, 8, 30),
    });

    expect(getByText(/1 Sep 2026/)).toBeTruthy();
  });

  it('says so when a folder is set but no backup has run yet', async () => {
    // "Aktif" on its own would imply a backup exists. Until one lands the user
    // is not covered, and the row must not suggest otherwise.
    const { getByText } = await renderWith({
      autoBackupUri: 'content://example/tree/x',
      lastBackupAt: null,
    });

    expect(getByText(/Belum ada backup/i)).toBeTruthy();
  });

  it('warns that the backup file is not encrypted', async () => {
    // The database is under SQLCipher; this file is not. The user is choosing
    // where it lands, so they need to know what they are placing there.
    const { getByText } = await renderWith({ autoBackupUri: 'content://example/tree/x' });

    expect(getByText(/tidak dienkripsi/i)).toBeTruthy();
  });
});

describe('Settings screen — Keamanan', () => {
  const setAppLockTimeout = jest.fn();
  const setScreenPrivacyEnabled = jest.fn();

  function useSettings(overrides: Record<string, unknown> = {}) {
    mockUseAppSettings.mockReturnValue({
      settings: {
        id: 'singleton',
        theme: 'system',
        remindersEnabled: true,
        appLockEnabled: false,
        appLockTimeoutSeconds: 60,
        screenPrivacyEnabled: false,
        ...overrides,
      },
      loading: false,
      setTheme: jest.fn(),
      setRemindersEnabled: jest.fn(),
      resetOnboarding: mockResetOnboarding,
      setAppLockTimeout,
      setScreenPrivacyEnabled,
    });
  }

  beforeEach(() => {
    mockPush.mockReset();
    setAppLockTimeout.mockReset();
    setScreenPrivacyEnabled.mockReset();
    mockDeviceHasScreenLock.mockReset();
    mockDeviceHasScreenLock.mockResolvedValue(true);
    useSettings();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows the lock switch off by default, without the options that only matter once it is on', async () => {
    const { getByTestId, queryByTestId } = await render(<SettingsScreen />);

    expect(getByTestId('settings-app-lock-switch').props.value).toBe(false);
    expect(queryByTestId('settings-app-lock-timeout')).toBeNull();
    expect(queryByTestId('settings-change-pin')).toBeNull();
  });

  it('refuses to turn the lock on when the phone has no screen lock, and says why', async () => {
    mockDeviceHasScreenLock.mockResolvedValue(false);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const { getByTestId } = await render(<SettingsScreen />);

    await fireEvent(getByTestId('settings-app-lock-switch'), 'valueChange', true);

    await waitFor(() => expect(alertSpy).toHaveBeenCalledTimes(1));
    expect(alertSpy.mock.calls[0][0]).toBe('Kunci layar HP diperlukan');
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('warns about the one way this can go wrong before going ahead', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const { getByTestId } = await render(<SettingsScreen />);

    await fireEvent(getByTestId('settings-app-lock-switch'), 'valueChange', true);

    await waitFor(() => expect(alertSpy).toHaveBeenCalledTimes(1));
    expect(alertSpy.mock.calls[0][0]).toBe('Sebelum mengaktifkan');
    expect(String(alertSpy.mock.calls[0][1])).toMatch(/menghapus kunci layar/);
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('opens the create-PIN screen once the warning is accepted', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const { getByTestId } = await render(<SettingsScreen />);
    await fireEvent(getByTestId('settings-app-lock-switch'), 'valueChange', true);
    await waitFor(() => expect(alertSpy).toHaveBeenCalled());

    const buttons = alertSpy.mock.calls[0][2] as { text: string; onPress?: () => void }[];
    buttons.find((button) => button.text === 'Lanjut')?.onPress?.();

    expect(mockPush).toHaveBeenCalledWith({ pathname: '/security/pin', params: { mode: 'create' } });
  });

  it('opens the disable screen, which asks for the PIN, when switched off', async () => {
    useSettings({ appLockEnabled: true });
    const { getByTestId } = await render(<SettingsScreen />);

    await fireEvent(getByTestId('settings-app-lock-switch'), 'valueChange', false);

    expect(mockPush).toHaveBeenCalledWith({ pathname: '/security/pin', params: { mode: 'disable' } });
  });

  it('offers the timeout and change-PIN rows once the lock is on', async () => {
    useSettings({ appLockEnabled: true });

    const { getByTestId } = await render(<SettingsScreen />);

    expect(getByTestId('settings-app-lock-timeout')).toBeTruthy();
    expect(getByTestId('settings-change-pin')).toBeTruthy();
  });

  it('changes the timeout', async () => {
    useSettings({ appLockEnabled: true });
    const { getByTestId } = await render(<SettingsScreen />);

    await fireEvent.press(getByTestId('segment-300'));

    expect(setAppLockTimeout).toHaveBeenCalledWith(300);
  });

  it('opens the change-PIN screen', async () => {
    useSettings({ appLockEnabled: true });
    const { getByTestId } = await render(<SettingsScreen />);

    await fireEvent.press(getByTestId('settings-change-pin'));

    expect(mockPush).toHaveBeenCalledWith({ pathname: '/security/pin', params: { mode: 'change' } });
  });

  it('turns hiding the screen contents on and off, independently of the lock', async () => {
    const { getByTestId } = await render(<SettingsScreen />);

    await fireEvent(getByTestId('settings-screen-privacy-switch'), 'valueChange', true);

    expect(setScreenPrivacyEnabled).toHaveBeenCalledWith(true);
  });

  it('says that the PIN alone does not hide the recent-apps preview', async () => {
    const { getByText } = await render(<SettingsScreen />);

    expect(getByText(/PIN saja tidak menyembunyikan/)).toBeTruthy();
  });
});
