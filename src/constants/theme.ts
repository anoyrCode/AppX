/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#101613',
    /** Page background — intentionally off-white so white cards read as raised. */
    background: '#F5F7F6',
    /** Card / sheet surface. */
    surface: '#FFFFFF',
    /** Inputs, chips, and other quiet fills sitting on a surface. */
    surfaceMuted: '#EFF3F1',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    textSecondary: '#6B7280',
    primary: '#1F9D55',
    /** Deep brand green from the splash artwork. */
    primaryStrong: '#0B3D2E',
    /** Low-contrast green wash for icon badges. */
    primarySoft: '#E4F3EA',
    expense: '#E53935',
    income: '#1F9D55',
    border: '#E4E9E6',
  },
  dark: {
    text: '#F3F6F4',
    background: '#0E1211',
    surface: '#181D1B',
    surfaceMuted: '#222826',
    backgroundElement: '#212225',
    backgroundSelected: '#2E3135',
    textSecondary: '#98A29D',
    primary: '#34C77A',
    primaryStrong: '#0B3D2E',
    primarySoft: '#16301F',
    expense: '#FF6B6B',
    income: '#34C77A',
    border: '#2A312E',
  },
} as const;

/** Corner radii. Cards use `lg`, controls `md`, chips `pill`. */
export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

/**
 * Card elevation. Kept deliberately soft — the mockup separates surfaces with
 * light and spacing, not heavy drop shadows.
 */
export const Elevation = {
  card: {
    shadowColor: '#0B3D2E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

/**
 * Tab bar height before the device's safe-area-bottom inset. This is the
 * single source of truth for that number — `app-tabs.tsx` uses it to size the
 * real navigator, and `useTabBarHeight()` uses the same constant so scroll
 * content padding can never drift out of sync with the actual bar again.
 */
export const TAB_BAR_BASE_HEIGHT = 54;
export const MaxContentWidth = 800;
