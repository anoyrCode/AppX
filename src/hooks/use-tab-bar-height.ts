import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TAB_BAR_BASE_HEIGHT } from '@/constants/theme';

/**
 * Actual rendered height of the bottom tab bar, safe-area inset included.
 * Scrollable screens use this for their bottom padding so the last row is
 * never hidden behind the bar — see `app-tabs.tsx` for the matching
 * navigator styling built from the same constant.
 */
export function useTabBarHeight(): number {
  const insets = useSafeAreaInsets();
  return TAB_BAR_BASE_HEIGHT + insets.bottom;
}
