import type { Ionicons } from '@expo/vector-icons';

/** Glyphs offered in the category icon picker (mockup layar 24). */
export const CATEGORY_ICONS: (keyof typeof Ionicons.glyphMap)[] = [
  'restaurant',
  'cafe',
  'bag',
  'cart',
  'car',
  'airplane',
  'flash',
  'home',
  'game-controller',
  'medkit',
  'school',
  'barbell',
  'gift',
  'wallet',
  'phone-portrait',
  'ellipsis-horizontal',
];

/** Swatches offered in the category colour picker (mockup layar 24). */
export const CATEGORY_COLORS: string[] = [
  '#1F9D55',
  '#2563EB',
  '#0891B2',
  '#DC2626',
  '#F59E0B',
  '#7C3AED',
  '#DB2777',
  '#6B7280',
];

/**
 * Builds the low-contrast wash behind a category glyph from its own colour, so
 * badges stay legible in both themes without hand-picking a second palette.
 */
export function withAlpha(hexColor: string, alpha: number): string {
  const clamped = Math.max(0, Math.min(1, alpha));
  const value = Math.round(clamped * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hexColor}${value}`;
}
