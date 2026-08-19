import { View, type ViewProps } from 'react-native';

import { Elevation, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type CardProps = ViewProps & {
  /** Set false when the card hosts its own edge-to-edge content. */
  padded?: boolean;
};

/** Raised white surface — the mockup's primary grouping device. */
export function Card({ style, padded = true, ...rest }: CardProps) {
  const theme = useTheme();

  return (
    <View
      style={[
        {
          backgroundColor: theme.surface,
          borderRadius: Radius.lg,
          padding: padded ? Spacing.three : 0,
        },
        Elevation.card,
        style,
      ]}
      {...rest}
    />
  );
}
