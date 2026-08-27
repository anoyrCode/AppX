import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { IconBadge } from '@/components/ui/icon-badge';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export interface OnboardingSlide {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
  /**
   * Marks a slide that describes something not built yet. Such a slide gets
   * an explicit badge, so the app never reads as promising a feature it
   * cannot deliver today.
   */
  comingSoon?: boolean;
}

export const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    icon: 'wallet-outline',
    title: 'Semua dompetmu, satu tempat',
    body: 'Cash, bank, e-wallet, dan kartu kredit dalam satu aplikasi. Saldo tiap dompet dihitung otomatis dari setiap transaksi yang kamu catat.',
  },
  {
    icon: 'flag-outline',
    title: 'Budget & target yang terpantau',
    body: 'Pasang batas belanja per kategori, kejar target tabungan, dan catat tagihan berulang — lengkap dengan pengingat sebelum jatuh tempo.',
  },
  {
    icon: 'lock-closed-outline',
    title: 'Datamu tidak ke mana-mana',
    body: 'Semua tersimpan terenkripsi di HP-mu sendiri. Tanpa akun, tanpa server, dan tetap jalan penuh walau sedang tidak ada internet.',
  },
  {
    icon: 'sparkles-outline',
    title: 'AI Auto-Capture',
    body: 'Nanti AppX bisa membaca notifikasi bank dan e-wallet lalu mencatat transaksimu sendiri. Untuk sekarang, pencatatan masih manual dulu.',
    comingSoon: true,
  },
];

export interface OnboardingProps {
  /** Called when the user finishes the last slide or skips ahead. */
  onDone: () => void;
}

export function Onboarding({ onDone }: OnboardingProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);

  const slide = ONBOARDING_SLIDES[index];
  const isLast = index === ONBOARDING_SLIDES.length - 1;

  const handleNext = () => {
    if (isLast) {
      onDone();
      return;
    }
    setIndex((current) => current + 1);
  };

  return (
    <View
      testID="onboarding"
      style={[
        styles.container,
        {
          backgroundColor: theme.background,
          paddingTop: insets.top + Spacing.four,
          paddingBottom: insets.bottom + Spacing.four,
        },
      ]}>
      <View style={styles.topBar}>
        {index > 0 ? (
          <Pressable
            testID="onboarding-back"
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            hitSlop={12}
            onPress={() => setIndex((current) => current - 1)}>
            <Ionicons name="chevron-back" size={24} color={theme.textSecondary} />
          </Pressable>
        ) : (
          <View style={styles.topBarSpacer} />
        )}

        {!isLast && (
          <Pressable
            testID="onboarding-skip"
            accessibilityRole="button"
            hitSlop={12}
            onPress={onDone}>
            <Text style={[styles.skip, { color: theme.textSecondary }]}>Lewati</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.body}>
        <IconBadge name={slide.icon} size={96} />

        {slide.comingSoon && (
          <View style={[styles.badge, { backgroundColor: theme.primarySoft }]}>
            <Text style={[styles.badgeLabel, { color: theme.primary }]}>Segera hadir</Text>
          </View>
        )}

        <Text style={[styles.title, { color: theme.text }]}>{slide.title}</Text>
        <Text style={[styles.description, { color: theme.textSecondary }]}>{slide.body}</Text>
      </View>

      <View style={styles.footer}>
        <View style={styles.dots}>
          {ONBOARDING_SLIDES.map((item, dotIndex) => (
            <View
              key={item.title}
              style={[
                styles.dot,
                dotIndex === index
                  ? { backgroundColor: theme.primary, width: 20 }
                  : { backgroundColor: theme.border },
              ]}
            />
          ))}
        </View>

        <Button
          testID="onboarding-next"
          label={isLast ? 'Mulai Sekarang' : 'Berikutnya'}
          onPress={handleNext}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: Spacing.four },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 24 },
  topBarSpacer: { width: 24 },
  skip: { fontSize: 15, fontWeight: '600' },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.three },
  badge: { paddingVertical: 4, paddingHorizontal: Spacing.three, borderRadius: Radius.pill },
  badgeLabel: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase' },
  title: { fontSize: 24, fontWeight: '700', textAlign: 'center' },
  description: { fontSize: 15, lineHeight: 22, textAlign: 'center', paddingHorizontal: Spacing.two },
  footer: { gap: Spacing.four },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.two },
  dot: { width: 8, height: 8, borderRadius: Radius.pill },
});
