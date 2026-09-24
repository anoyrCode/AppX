import { render, waitFor } from '@testing-library/react-native';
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
