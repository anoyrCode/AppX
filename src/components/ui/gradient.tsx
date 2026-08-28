import type { ComponentType } from 'react';
import { View, type ViewProps } from 'react-native';

export type GradientProps = ViewProps & {
  colors: readonly string[];
  start?: { x: number; y: number };
  end?: { x: number; y: number };
};

/**
 * expo-linear-gradient if the build has it, a flat panel if not.
 *
 * The module is native, and this is used on the first screen a fresh install
 * renders as well as on the home dashboard — a missing module at import time
 * would take those screens down whole, the same failure that cost the Settings
 * screen twice. Losing the gradation is a fair trade against that.
 */
export const Gradient: ComponentType<GradientProps> = (() => {
  try {
    return require('expo-linear-gradient').LinearGradient as ComponentType<GradientProps>;
  } catch {
    const Fallback = ({ colors, start, end, style, ...rest }: GradientProps) => (
      <View style={[style, { backgroundColor: colors[0] }]} {...rest} />
    );
    Fallback.displayName = 'GradientFallback';
    return Fallback;
  }
})();
