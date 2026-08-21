/**
 * Learn more about light and dark modes:
 * https://docs.expo.dev/guides/color-schemes/
 */

import { createContext, useContext } from 'react';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { ThemePreference } from '@/features/settings/appSettingsRepository';

// No provider wrapping a component is a perfectly normal state (most tests,
// and any render before ThemePreferenceProvider's own DB read resolves) —
// default to null rather than throwing, so useTheme() keeps working exactly
// as it did before this preference existed.
export const ThemePreferenceContext = createContext<ThemePreference | null>(null);

export function useTheme() {
  const scheme = useColorScheme();
  const preference = useContext(ThemePreferenceContext);
  const systemResolved = scheme === 'unspecified' ? 'light' : scheme;
  const resolved = preference && preference !== 'system' ? preference : systemResolved;

  return Colors[resolved];
}
