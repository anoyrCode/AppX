import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { IconBadge } from '@/components/ui/icon-badge';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function SettingsScreen() {
  const theme = useTheme();

  return (
    <Screen>
      <ScreenHeader title="Settings" subtitle="Preferensi aplikasi" />

      <View style={styles.menu}>
        <Pressable
          testID="settings-transaction-link"
          accessibilityRole="button"
          onPress={() => router.push('/transaction')}
          style={({ pressed }) => pressed && styles.pressed}>
          <Card style={styles.row}>
            <IconBadge name="receipt-outline" />
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Riwayat Transaksi</Text>
              <Text style={[styles.rowSubtitle, { color: theme.textSecondary }]}>
                Lihat, ubah, atau hapus catatan transaksi
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
          </Card>
        </Pressable>

        <Pressable
          testID="settings-category-link"
          accessibilityRole="button"
          onPress={() => router.push('/category')}
          style={({ pressed }) => pressed && styles.pressed}>
          <Card style={styles.row}>
            <IconBadge name="pricetags-outline" />
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Kategori</Text>
              <Text style={[styles.rowSubtitle, { color: theme.textSecondary }]}>
                Atur kategori pemasukan dan pengeluaran
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
          </Card>
        </Pressable>

        <Pressable
          testID="settings-goals-link"
          accessibilityRole="button"
          onPress={() => router.push('/goals')}
          style={({ pressed }) => pressed && styles.pressed}>
          <Card style={styles.row}>
            <IconBadge name="flag-outline" />
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Goals</Text>
              <Text style={[styles.rowSubtitle, { color: theme.textSecondary }]}>
                Atur target tabungan dan pantau progressnya
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
          </Card>
        </Pressable>

        <Pressable
          testID="settings-bills-link"
          accessibilityRole="button"
          onPress={() => router.push('/bills')}
          style={({ pressed }) => pressed && styles.pressed}>
          <Card style={styles.row}>
            <IconBadge name="calendar-outline" />
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Bills</Text>
              <Text style={[styles.rowSubtitle, { color: theme.textSecondary }]}>
                Kelola tagihan berulang dan pengingatnya
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
          </Card>
        </Pressable>

        <Pressable
          testID="settings-reports-link"
          accessibilityRole="button"
          onPress={() => router.push('/reports')}
          style={({ pressed }) => pressed && styles.pressed}>
          <Card style={styles.row}>
            <IconBadge name="document-text-outline" />
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Reports</Text>
              <Text style={[styles.rowSubtitle, { color: theme.textSecondary }]}>
                Export laporan bulanan ke PDF
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
          </Card>
        </Pressable>

        <Pressable
          testID="settings-tasks-link"
          accessibilityRole="button"
          onPress={() => router.push('/tasks')}
          style={({ pressed }) => pressed && styles.pressed}>
          <Card style={styles.row}>
            <IconBadge name="checkbox-outline" />
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Tasks</Text>
              <Text style={[styles.rowSubtitle, { color: theme.textSecondary }]}>
                Kelola tugas keuangan dan deadline-nya
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
          </Card>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  menu: { gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  pressed: { opacity: 0.7 },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 15, fontWeight: '600' },
  rowSubtitle: { fontSize: 12, lineHeight: 17 },
});
