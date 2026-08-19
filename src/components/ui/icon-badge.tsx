import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export interface IconBadgeProps {
  name: keyof typeof Ionicons.glyphMap;
  /** Glyph colour. Defaults to the brand green. */
  color?: string;
  /** Fill behind the glyph. Defaults to the soft green wash. */
  background?: string;
  size?: number;
}

/** Rounded square holding a single glyph — used to identify rows at a glance. */
export function IconBadge({ name, color, background, size = 44 }: IconBadgeProps) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: Radius.md,
          backgroundColor: background ?? theme.primarySoft,
        },
      ]}>
      <Ionicons name={name} size={Math.round(size * 0.5)} color={color ?? theme.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center' },
});
