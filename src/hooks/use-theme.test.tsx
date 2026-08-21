import { renderHook } from '@testing-library/react-native';
import { ThemePreferenceContext, useTheme } from './use-theme';
import { Colors } from '@/constants/theme';

describe('useTheme', () => {
  it('falls back to the system color scheme when no provider wraps it', async () => {
    // jest.setup.js's react-native-safe-area-context mock doesn't affect the
    // color scheme; the project's default test environment reports "light".
    const { result } = await renderHook(() => useTheme());

    expect(result.current).toEqual(Colors.light);
  });

  it('uses the stored preference when it is "dark", regardless of system scheme', async () => {
    const { result } = await renderHook(() => useTheme(), {
      wrapper: ({ children }) => (
        <ThemePreferenceContext.Provider value="dark">{children}</ThemePreferenceContext.Provider>
      ),
    });

    expect(result.current).toEqual(Colors.dark);
  });

  it('falls back to the system color scheme when the stored preference is "system"', async () => {
    const { result } = await renderHook(() => useTheme(), {
      wrapper: ({ children }) => (
        <ThemePreferenceContext.Provider value="system">{children}</ThemePreferenceContext.Provider>
      ),
    });

    expect(result.current).toEqual(Colors.light);
  });
});
