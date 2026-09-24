import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { IconBadge } from '@/components/ui/icon-badge';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Spacing } from '@/constants/theme';
import { useDb } from '@/db/DbProvider';
import { deviceHasScreenLock } from '@/features/security/deviceAuth';
import { buildExportSnapshot, exportDataToFile } from '@/features/settings/exportData';
import { pickAndImportFile } from '@/features/settings/importData';
import { useAppSettings } from '@/features/settings/useAppSettings';
import { formatDate } from '@/lib/formatDate';
import type { ThemePreference } from '@/features/settings/appSettingsRepository';
import { useTabBarHeight } from '@/hooks/use-tab-bar-height';
import { useTheme } from '@/hooks/use-theme';

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

const LOCK_TIMEOUT_OPTIONS = [
  { value: '0', label: 'Segera' },
  { value: '60', label: '1 menit' },
  { value: '300', label: '5 menit' },
];

export default function SettingsScreen() {
  const theme = useTheme();
  const tabBarHeight = useTabBarHeight();
  const db = useDb();
  const {
    settings,
    setTheme,
    setRemindersEnabled,
    setAutoBackupEnabled,
    resetOnboarding,
    setAppLockTimeout,
    setScreenPrivacyEnabled,
  } = useAppSettings();
  const [exporting, setExporting] = useState(false);

  const autoBackupOn = settings?.autoBackupUri != null;
  // "Aktif" alone would imply a backup exists; until one lands the user is not
  // actually covered yet, and the row must not suggest otherwise.
  const autoBackupStatus = !autoBackupOn
    ? 'Simpan salinan harian ke folder pilihanmu, supaya data tetap ada meski aplikasi dihapus'
    : settings?.lastBackupAt
      ? `Aktif — terakhir ${formatDate(settings.lastBackupAt)}`
      : 'Aktif — Belum ada backup yang tersimpan';

  const appLockOn = settings?.appLockEnabled ?? false;

  const handleLockToggle = async (next: boolean) => {
    if (!next) {
      router.push({ pathname: '/security/pin', params: { mode: 'disable' } });
      return;
    }
    // Forgetting the AppX PIN is recovered through the phone's own lock, so the
    // lock is only offered where there is one to fall back on.
    if (!(await deviceHasScreenLock())) {
      Alert.alert(
        'Kunci layar HP diperlukan',
        'AppX memakai kunci layar HP untuk memulihkan PIN yang lupa. Atur dulu kunci layar (PIN, pola, atau kata sandi) di pengaturan HP, lalu coba lagi.'
      );
      return;
    }
    Alert.alert(
      'Sebelum mengaktifkan',
      'Jika kamu nanti menghapus kunci layar HP lalu lupa PIN AppX, PIN tidak bisa dipulihkan dan satu-satunya jalan adalah memasang ulang aplikasi (data hilang kecuali kamu punya backup).',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Lanjut',
          onPress: () => router.push({ pathname: '/security/pin', params: { mode: 'create' } }),
        },
      ]
    );
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const snapshot = await buildExportSnapshot(db);
      await exportDataToFile(snapshot);
    } catch {
      Alert.alert('Gagal export data', 'Terjadi kesalahan saat membuat file backup. Coba lagi.');
    } finally {
      setExporting(false);
    }
  };

  const handleImport = () => {
    Alert.alert(
      'Import Data',
      'Ini akan menghapus semua data saat ini dan menggantinya dengan isi file backup. Lanjutkan?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Import',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await pickAndImportFile(db);
              if (!result) {
                return;
              }
              Alert.alert('Import berhasil', 'Data kamu sudah dipulihkan dari file backup.');
            } catch {
              Alert.alert('Gagal import data', 'File backup tidak valid atau rusak.');
            }
          },
        },
      ]
    );
  };

  return (
    <Screen>
      <ScreenHeader title="Settings" subtitle="Preferensi aplikasi" />

      <ScrollView
        testID="settings-scroll"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: tabBarHeight + Spacing.four },
        ]}>
        <Card style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Preferences</Text>
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Currency</Text>
            <Text style={[styles.infoValue, { color: theme.text }]}>IDR - Indonesian Rupiah</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Language</Text>
            <Text style={[styles.infoValue, { color: theme.text }]}>Bahasa Indonesia</Text>
          </View>
          <View style={styles.themeRow}>
            <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Theme</Text>
            <SegmentedControl
              options={THEME_OPTIONS}
              value={settings?.theme ?? 'system'}
              onChange={setTheme}
            />
          </View>
        </Card>

        <Card style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Notifications</Text>
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Reminder</Text>
            <Switch
              testID="settings-reminders-switch"
              value={settings?.remindersEnabled ?? true}
              onValueChange={setRemindersEnabled}
              trackColor={{ true: theme.primary }}
            />
          </View>
        </Card>

        <Card style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Keamanan</Text>

          <View style={styles.row}>
            <IconBadge name="lock-closed-outline" />
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Kunci Aplikasi</Text>
              <Text style={[styles.rowSubtitle, { color: theme.textSecondary }]}>
                Minta PIN 6 angka setiap membuka AppX
              </Text>
            </View>
            <Switch
              testID="settings-app-lock-switch"
              value={appLockOn}
              onValueChange={handleLockToggle}
              trackColor={{ true: theme.primary }}
            />
          </View>

          {appLockOn && (
            <>
              <View style={styles.themeRow}>
                <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>Kunci otomatis</Text>
                <View testID="settings-app-lock-timeout">
                  <SegmentedControl
                    options={LOCK_TIMEOUT_OPTIONS}
                    value={String(settings?.appLockTimeoutSeconds ?? 60)}
                    onChange={(value) => setAppLockTimeout(Number(value))}
                  />
                </View>
              </View>

              <PressableScale
                testID="settings-change-pin"
                accessibilityRole="button"
                onPress={() =>
                  router.push({ pathname: '/security/pin', params: { mode: 'change' } })
                }>
                <View style={styles.row}>
                  <IconBadge name="key-outline" />
                  <View style={styles.rowText}>
                    <Text style={[styles.rowTitle, { color: theme.text }]}>Ubah PIN</Text>
                    <Text style={[styles.rowSubtitle, { color: theme.textSecondary }]}>
                      Konfirmasi PIN lama, lalu buat yang baru
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
                </View>
              </PressableScale>
            </>
          )}

          <View style={styles.row}>
            <IconBadge name="eye-off-outline" />
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>
                Sembunyikan isi & blokir tangkapan layar
              </Text>
              <Text style={[styles.rowSubtitle, { color: theme.textSecondary }]}>
                Thumbnail di daftar aplikasi terbaru jadi kosong, dan screenshot serta rekaman
                layar diblokir. PIN saja tidak menyembunyikan thumbnail; saklar ini yang
                melakukannya.
              </Text>
            </View>
            <Switch
              testID="settings-screen-privacy-switch"
              value={settings?.screenPrivacyEnabled ?? false}
              onValueChange={setScreenPrivacyEnabled}
              trackColor={{ true: theme.primary }}
            />
          </View>
        </Card>

        <Card style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Tentang</Text>
          <PressableScale
            testID="settings-replay-onboarding"
            accessibilityRole="button"
            onPress={resetOnboarding}>
            <View style={styles.row}>
              <IconBadge name="sparkles-outline" />
              <View style={styles.rowText}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Lihat Perkenalan Lagi</Text>
                <Text style={[styles.rowSubtitle, { color: theme.textSecondary }]}>
                  Putar ulang slide perkenalan yang muncul saat pertama membuka aplikasi
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
            </View>
          </PressableScale>
        </Card>

        <Card style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Data</Text>
          <View style={styles.row}>
            <IconBadge name="shield-checkmark-outline" />
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Backup Otomatis</Text>
              <Text style={[styles.rowSubtitle, { color: theme.textSecondary }]}>
                {autoBackupStatus}
              </Text>
              {/* Stated up front, not once it is already on: the database is
                  under SQLCipher but this file is not, and the user is about
                  to choose where it lands. */}
              <Text style={[styles.rowSubtitle, { color: theme.textSecondary }]}>
                File backup tidak dienkripsi — pilih folder yang hanya kamu akses.
              </Text>
            </View>
            <Switch
              testID="settings-auto-backup-switch"
              value={autoBackupOn}
              onValueChange={setAutoBackupEnabled}
              trackColor={{ true: theme.primary }}
            />
          </View>

          <PressableScale
            testID="settings-export-button"
            accessibilityRole="button"
            onPress={handleExport}
            disabled={exporting}>
            <View style={styles.row}>
              <IconBadge name="download-outline" />
              <View style={styles.rowText}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>
                  {exporting ? 'Membuat file backup...' : 'Export Data'}
                </Text>
                <Text style={[styles.rowSubtitle, { color: theme.textSecondary }]}>
                  Simpan semua data kamu ke satu file lokal
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
            </View>
          </PressableScale>

          <PressableScale
            testID="settings-import-button"
            accessibilityRole="button"
            onPress={handleImport}>
            <View style={styles.row}>
              <IconBadge name="cloud-upload-outline" />
              <View style={styles.rowText}>
                <Text style={[styles.rowTitle, { color: theme.text }]}>Import Data</Text>
                <Text style={[styles.rowSubtitle, { color: theme.textSecondary }]}>
                  Pulihkan data dari file backup
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
            </View>
          </PressableScale>
        </Card>

        <View style={styles.menu}>
          <PressableScale
            testID="settings-transaction-link"
            accessibilityRole="button"
            onPress={() => router.push('/transaction')}>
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
          </PressableScale>

          <PressableScale
            testID="settings-category-link"
            accessibilityRole="button"
            onPress={() => router.push('/category')}>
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
          </PressableScale>

          <PressableScale
            testID="settings-goals-link"
            accessibilityRole="button"
            onPress={() => router.push('/goals')}>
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
          </PressableScale>

          <PressableScale
            testID="settings-bills-link"
            accessibilityRole="button"
            onPress={() => router.push('/bills')}>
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
          </PressableScale>

          <PressableScale
            testID="settings-reports-link"
            accessibilityRole="button"
            onPress={() => router.push('/reports')}>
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
          </PressableScale>

          <PressableScale
            testID="settings-tasks-link"
            accessibilityRole="button"
            onPress={() => router.push('/tasks')}>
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
          </PressableScale>
          </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingTop: Spacing.one },
  section: { gap: Spacing.three, marginBottom: Spacing.three },
  sectionTitle: { fontSize: 13, fontWeight: '700', textTransform: 'uppercase' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  themeRow: { gap: Spacing.two },
  infoLabel: { fontSize: 14, fontWeight: '500' },
  infoValue: { fontSize: 14, fontWeight: '600' },
  menu: { gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 15, fontWeight: '600' },
  rowSubtitle: { fontSize: 12, lineHeight: 17 },
});
