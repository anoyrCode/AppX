import { StyleSheet, Text } from 'react-native';

import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function SettingsScreen() {
  const theme = useTheme();

  return (
    <Screen>
      <ScreenHeader title="Settings" subtitle="Preferensi aplikasi" />
      <Card style={styles.card}>
        <Text style={[styles.placeholderTitle, { color: theme.text }]}>Segera hadir</Text>
        <Text style={[styles.placeholderBody, { color: theme.textSecondary }]}>
          Kategori, mata uang, dan export data diatur di sini nanti.
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.one },
  placeholderTitle: { fontSize: 16, fontWeight: '600' },
  placeholderBody: { fontSize: 13, lineHeight: 19 },
});
