import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { EmptyState } from '@/components/ui/empty-state';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export interface ListStateProps {
  loading: boolean;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
}

/**
 * What a list shows when it has no rows: a spinner while the first load runs,
 * then an empty state. Without the spinner the screen is simply blank for a
 * beat, which reads as broken rather than loading.
 */
export function ListState({ loading, ...emptyProps }: ListStateProps) {
  const theme = useTheme();

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={theme.primary} />
      </View>
    );
  }

  return <EmptyState {...emptyProps} />;
}

const styles = StyleSheet.create({
  loading: { paddingVertical: Spacing.six, alignItems: 'center' },
});
