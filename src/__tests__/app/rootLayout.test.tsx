import { render, waitFor } from '@testing-library/react-native';
import type { AppLock } from '@/features/security/useAppLock';
import { AppShell } from '@/components/app-shell';

const mockUseOnboardingGate = jest.fn();
const mockComplete = jest.fn(() => Promise.resolve());

jest.mock('@/features/settings/useOnboardingGate', () => ({
  useOnboardingGate: () => mockUseOnboardingGate(),
}));

const mockPruneStaleExports = jest.fn((..._args: unknown[]) => 0);
jest.mock('@/features/settings/exportCache', () => ({
  pruneStaleExports: (...args: unknown[]) => mockPruneStaleExports(...args),
}));

const mockUseAutoBackup = jest.fn((..._args: unknown[]) => undefined);
jest.mock('@/features/settings/useAutoBackup', () => ({
  useAutoBackup: (...args: unknown[]) => mockUseAutoBackup(...args),
}));

const mockUseSecuritySettings = jest.fn((..._args: unknown[]): unknown => null);
jest.mock('@/features/security/useSecuritySettings', () => ({
  useSecuritySettings: (...args: unknown[]) => mockUseSecuritySettings(...args),
}));

const OPEN: AppLock = { checking: false, mustGate: false, overlay: false, unlock: jest.fn() };
const mockUseAppLock = jest.fn((..._args: unknown[]): AppLock => OPEN);
jest.mock('@/features/security/useAppLock', () => ({
  useAppLock: (...args: unknown[]) => mockUseAppLock(...args),
}));

const mockUseScreenPrivacy = jest.fn((..._args: unknown[]) => undefined);
jest.mock('@/features/security/useScreenPrivacy', () => ({
  useScreenPrivacy: (...args: unknown[]) => mockUseScreenPrivacy(...args),
}));

const mockLockScreenProps: { current: { overlay?: boolean; onUnlocked: () => void } | null } = {
  current: null,
};
jest.mock('@/components/lock/LockScreen', () => {
  const { Text: RNText } = require('react-native');
  return {
    LockScreen: (props: { overlay?: boolean; onUnlocked: () => void }) => {
      mockLockScreenProps.current = props;
      return <RNText>LOCK</RNText>;
    },
  };
});

jest.mock('@/components/app-tabs', () => {
  const { Text: RNText } = require('react-native');
  return { __esModule: true, default: () => <RNText>TABS</RNText> };
});

jest.mock('@/components/onboarding', () => {
  const { Text: RNText } = require('react-native');
  return {
    ONBOARDING_SLIDES: [],
    Onboarding: ({ onDone }: { onDone: () => void }) => {
      mockOnDoneCapture.current = onDone;
      return <RNText>ONBOARDING</RNText>;
    },
  };
});

const mockOnDoneCapture: { current: (() => void) | null } = { current: null };

// Every test starts with the lock out of the way; the lock's own describe below
// overrides it per test.
beforeEach(() => {
  mockUseSecuritySettings.mockReturnValue(null);
  mockUseAppLock.mockReturnValue(OPEN);
  mockUseScreenPrivacy.mockClear();
  mockLockScreenProps.current = null;
});

describe('AppShell', () => {
  beforeEach(() => {
    mockUseOnboardingGate.mockReset();
    mockComplete.mockClear();
    mockOnDoneCapture.current = null;
    mockUseAutoBackup.mockClear();
  });

  it('renders nothing while the onboarding flag is still loading', async () => {
    mockUseOnboardingGate.mockReturnValue({ loading: true, completed: false, complete: mockComplete });

    const { queryByText } = await render(<AppShell />);

    expect(queryByText('TABS')).toBeNull();
    expect(queryByText('ONBOARDING')).toBeNull();
  });

  it('shows onboarding instead of the tabs on a fresh install', async () => {
    mockUseOnboardingGate.mockReturnValue({ loading: false, completed: false, complete: mockComplete });

    const { getByText, queryByText } = await render(<AppShell />);

    expect(getByText('ONBOARDING')).toBeTruthy();
    // The tab bar must not sit behind the slides.
    expect(queryByText('TABS')).toBeNull();
  });

  it('goes straight to the tabs once onboarding is done', async () => {
    mockUseOnboardingGate.mockReturnValue({ loading: false, completed: true, complete: mockComplete });

    const { getByText, queryByText } = await render(<AppShell />);

    expect(getByText('TABS')).toBeTruthy();
    expect(queryByText('ONBOARDING')).toBeNull();
  });

  it('persists completion when onboarding reports it is done', async () => {
    mockUseOnboardingGate.mockReturnValue({ loading: false, completed: false, complete: mockComplete });
    await render(<AppShell />);

    mockOnDoneCapture.current?.();

    await waitFor(() => expect(mockComplete).toHaveBeenCalledTimes(1));
  });
});

describe('AppShell and automatic backups', () => {
  beforeEach(() => {
    mockUseOnboardingGate.mockReset();
    mockUseAutoBackup.mockClear();
  });

  it('holds off while the onboarding flag is still loading', async () => {
    mockUseOnboardingGate.mockReturnValue({ loading: true, completed: false, complete: mockComplete });

    await render(<AppShell />);

    expect(mockUseAutoBackup).toHaveBeenCalledWith(false);
  });

  it('holds off during onboarding, when there is nothing worth backing up yet', async () => {
    mockUseOnboardingGate.mockReturnValue({ loading: false, completed: false, complete: mockComplete });

    await render(<AppShell />);

    expect(mockUseAutoBackup).toHaveBeenCalledWith(false);
  });

  it('runs once the user is actually in the app', async () => {
    mockUseOnboardingGate.mockReturnValue({ loading: false, completed: true, complete: mockComplete });

    await render(<AppShell />);

    expect(mockUseAutoBackup).toHaveBeenCalledWith(true);
  });
});

describe('AppShell and leftover exports', () => {
  beforeEach(() => {
    mockUseOnboardingGate.mockReset();
    mockPruneStaleExports.mockClear();
  });

  it('clears old exports out of the cache when the app opens', async () => {
    // Exports are plaintext copies of the user's data. Whatever the last
    // session left behind is removed at launch, not only at the next export.
    mockUseOnboardingGate.mockReturnValue({ loading: true, completed: false, complete: mockComplete });

    await render(<AppShell />);

    expect(mockPruneStaleExports).toHaveBeenCalledTimes(1);
  });

  it('does it once, not on every re-render', async () => {
    mockUseOnboardingGate.mockReturnValue({ loading: false, completed: true, complete: mockComplete });

    const { rerender } = await render(<AppShell />);
    await rerender(<AppShell />);

    expect(mockPruneStaleExports).toHaveBeenCalledTimes(1);
  });
});

describe('AppShell and the app lock', () => {
  const unlock = jest.fn();

  beforeEach(() => {
    mockUseOnboardingGate.mockReset();
    mockUseOnboardingGate.mockReturnValue({ loading: false, completed: true, complete: mockComplete });
    unlock.mockClear();
  });

  it('renders nothing while it is still unknown whether the lock is on', async () => {
    mockUseAppLock.mockReturnValue({ checking: true, mustGate: false, overlay: false, unlock });

    const { queryByText } = await render(<AppShell />);

    expect(queryByText('TABS')).toBeNull();
    expect(queryByText('LOCK')).toBeNull();
  });

  it('shows only the lock screen on a cold start, with the app not mounted at all', async () => {
    mockUseAppLock.mockReturnValue({ checking: false, mustGate: true, overlay: false, unlock });

    const { getByText, queryByText } = await render(<AppShell />);

    expect(getByText('LOCK')).toBeTruthy();
    // Not merely hidden: nothing of the app may exist to be seen or read.
    expect(queryByText('TABS')).toBeNull();
    expect(mockLockScreenProps.current?.overlay).toBeFalsy();
  });

  it('covers the running app with the lock screen after a long absence', async () => {
    mockUseAppLock.mockReturnValue({ checking: false, mustGate: false, overlay: true, unlock });

    const { getByText } = await render(<AppShell />);

    // The app stays mounted underneath, so a half-typed entry survives. RNTL
    // leaves out anything hidden from accessibility unless asked, which is why
    // the flag is needed here to see it at all.
    expect(getByText('TABS', { includeHiddenElements: true })).toBeTruthy();
    expect(getByText('LOCK')).toBeTruthy();
    expect(mockLockScreenProps.current?.overlay).toBe(true);
  });

  it('hides the app underneath from screen readers while it is covered', async () => {
    mockUseAppLock.mockReturnValue({ checking: false, mustGate: false, overlay: true, unlock });

    const { getByTestId, queryByText } = await render(<AppShell />);

    // Queries skip what a screen reader would skip, so the app being absent from
    // an ordinary query is the proof it is hidden; the props are the mechanism.
    expect(queryByText('TABS')).toBeNull();
    const content = getByTestId('app-content', { includeHiddenElements: true });
    expect(content.props.importantForAccessibility).toBe('no-hide-descendants');
    expect(content.props.accessibilityElementsHidden).toBe(true);
  });

  it('leaves the app readable when it is not covered', async () => {
    const { getByTestId } = await render(<AppShell />);

    expect(getByTestId('app-content').props.importantForAccessibility).toBe('auto');
    expect(getByTestId('app-content').props.accessibilityElementsHidden).toBe(false);
  });

  it('passes the lock screen the way to unlock', async () => {
    mockUseAppLock.mockReturnValue({ checking: false, mustGate: true, overlay: false, unlock });

    await render(<AppShell />);
    mockLockScreenProps.current?.onUnlocked();

    expect(unlock).toHaveBeenCalledTimes(1);
  });

  it('shows onboarding first, even if the lock would otherwise gate', async () => {
    mockUseOnboardingGate.mockReturnValue({ loading: false, completed: false, complete: mockComplete });
    mockUseAppLock.mockReturnValue({ checking: false, mustGate: true, overlay: false, unlock });

    const { getByText, queryByText } = await render(<AppShell />);

    expect(getByText('ONBOARDING')).toBeTruthy();
    expect(queryByText('LOCK')).toBeNull();
  });

  it('tells the lock whether onboarding is done, so a fresh install is never locked', async () => {
    const settings = { appLockEnabled: true, appLockTimeoutSeconds: 60, screenPrivacyEnabled: false };
    mockUseSecuritySettings.mockReturnValue(settings);

    await render(<AppShell />);

    expect(mockUseAppLock).toHaveBeenCalledWith(settings, true);
  });

  it('applies the screen privacy setting, and waits while it is unknown', async () => {
    mockUseSecuritySettings.mockReturnValue(null);
    await render(<AppShell />);
    expect(mockUseScreenPrivacy).toHaveBeenLastCalledWith(null);

    mockUseSecuritySettings.mockReturnValue({
      appLockEnabled: false,
      appLockTimeoutSeconds: 60,
      screenPrivacyEnabled: true,
    });
    await render(<AppShell />);
    expect(mockUseScreenPrivacy).toHaveBeenLastCalledWith(true);
  });
});
