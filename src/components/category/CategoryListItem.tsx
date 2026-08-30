import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Card } from '@/components/ui/card';
import { PressableScale } from '@/components/ui/pressable-scale';
import { IconBadge } from '@/components/ui/icon-badge';
import { Spacing } from '@/constants/theme';
import { withAlpha } from '@/features/category/categoryOptions';
import { useTheme } from '@/hooks/use-theme';
import type { Category } from '@/features/category/categoryRepository';

export interface CategoryListItemProps {
  category: Category;
  onPress?: (category: Category) => void;
}

export const CategoryListItem = memo(function CategoryListItem({ category, onPress }: CategoryListItemProps) {
  const theme = useTheme();

  return (
    <PressableScale
      testID={`category-item-${category.id}`}
      accessibilityRole="button"
      onPress={() => onPress?.(category)}>
      <Card style={styles.card}>
        <IconBadge
          name={category.icon as keyof typeof Ionicons.glyphMap}
          color={category.color}
          background={withAlpha(category.color, 0.14)}
        />
        <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
          {category.name}
        </Text>
        <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
      </Card>
    </PressableScale>
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.two + 2,
  },
  name: { flex: 1, fontSize: 15, fontWeight: '600' },
});
