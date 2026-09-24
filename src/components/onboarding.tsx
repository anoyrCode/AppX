import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export interface OnboardingSlide {
  icon: keyof typeof Ionicons.glyphMap;
  /** Small accent glyph on the floating badge beside the phone silhouette. */
  badgeIcon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
  /**
   * Marks a slide that describes something not built yet. Such a slide gets
   * an explicit badge, so the app never reads as promising a feature it
   * cannot deliver today.
   */
  comingSoon?: boolean;
}

/**
 * Privacy comes first: this is a finance app, and the first thing worth telling
 * someone is where their data lives. The "coming soon" slide stays last.
 */
export const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    icon: 'lock-closed-outline',
    badgeIcon: 'shield-checkmark-outline',
    title: 'Datamu hanya ada di HP-mu',
    // Says what is true, not that the data is "guaranteed safe": with no cloud
    // an uninstall erases it, so the backup switch belongs in the same breath.
    body: 'Tersimpan terenkripsi di dalam aplikasi, tanpa akun dan server. Tak ada cloud, jadi nyalakan Backup Otomatis di menu Settings agar datamu tidak hilang saat ganti HP atau aplikasi terhapus.',
  },
  {
    icon: 'wallet-outline',
    badgeIcon: 'card-outline',
    title: 'Semua dompetmu, satu tempat',
    body: 'Cash, bank, e-wallet, dan kartu kredit dalam satu aplikasi. Saldo tiap dompet dihitung otomatis dari setiap transaksi yang kamu catat.',
  },
  {
    icon: 'flag-outline',
    badgeIcon: 'trending-up-outline',
    title: 'Budget & target yang terpantau',
    body: 'Pasang batas belanja per kategori, kejar target tabungan, dan catat tagihan berulang — lengkap dengan pengingat sebelum jatuh tempo.',
  },
  {
    icon: 'sparkles-outline',
    badgeIcon: 'notifications-outline',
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
    <View testID="onboarding" style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Back chevron + page dots sit directly on the plain background, as in
          the mockup — there is no coloured hero panel to anchor them to. */}
      <View
        testID="onboarding-top-bar"
        style={[styles.topBar, { paddingTop: insets.top + Spacing.two }]}>
        {index > 0 ? (
          <Pressable
            testID="onboarding-back"
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            hitSlop={12}
            onPress={() => setIndex((current) => current - 1)}>
            <Ionicons name="chevron-back" size={22} color={theme.textSecondary} />
          </Pressable>
        ) : (
          <View style={styles.topBarSpacer} />
        )}

        <View style={styles.dots}>
          {ONBOARDING_SLIDES.map((item, dotIndex) => {
            const active = dotIndex === index;
            return (
              <View
                key={item.title}
                testID={`onboarding-dot-${dotIndex}`}
                accessibilityRole="image"
                accessibilityState={{ selected: active }}
                style={[
                  styles.dot,
                  active ? { backgroundColor: theme.primary, width: 18 } : { backgroundColor: theme.border },
                ]}
              />
            );
          })}
        </View>

        <View style={styles.topBarSpacer} />
      </View>

      <View style={styles.content}>
        <Animated.View
          key={`copy-${index}`}
          entering={FadeIn.duration(320)}
          exiting={FadeOut.duration(160)}
          style={styles.copy}>
          {slide.comingSoon && (
            <View style={[styles.badge, { backgroundColor: theme.primarySoft }]}>
              <Text style={[styles.badgeLabel, { color: theme.primary }]}>Segera hadir</Text>
            </View>
          )}
          <Text style={[styles.title, { color: theme.text }]}>{slide.title}</Text>
          <Text style={[styles.description, { color: theme.textSecondary }]}>{slide.body}</Text>
        </Animated.View>

        {/* A phone silhouette with the feature glyph on its screen, plus a
            floating accent badge — the closest a handful of primitives can
            get to the mockup's custom illustration, without image assets. */}
        <Animated.View
          key={`art-${index}`}
          entering={FadeIn.duration(360)}
          exiting={FadeOut.duration(160)}
          testID="onboarding-illustration"
          style={styles.illustration}>
          <View style={[styles.glow, { backgroundColor: theme.primarySoft }]} />
          <View style={[styles.phone, { borderColor: theme.border, backgroundColor: theme.surface }]}>
            <View style={[styles.notch, { backgroundColor: theme.border }]} />
            <Ionicons name={slide.icon} size={56} color={theme.primary} />
          </View>
          <View style={[styles.floatingBadge, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name={slide.badgeIcon} size={20} color={theme.primary} />
          </View>
        </Animated.View>
      </View>

      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.four }]}>
        <Button
          testID="onboarding-skip"
          label="Lewati"
          variant="ghost"
          onPress={onDone}
          style={styles.skipButton}
        />
        <Button
          testID="onboarding-next"
          label={isLast ? 'Mulai Sekarang' : 'Berikutnya'}
          onPress={handleNext}
          style={styles.nextButton}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
  },
  topBarSpacer: { width: 22 },
  dots: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  dot: { width: 6, height: 6, borderRadius: Radius.pill },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.five,
    alignItems: 'center',
  },
  copy: { alignItems: 'center', gap: Spacing.two },
  badge: { paddingVertical: 5, paddingHorizontal: Spacing.three, borderRadius: Radius.pill },
  badgeLabel: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4 },
  title: { fontSize: 24, fontWeight: '700', textAlign: 'center', letterSpacing: -0.4 },
  description: { fontSize: 14, lineHeight: 21, textAlign: 'center', paddingHorizontal: Spacing.two },
  illustration: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
    width: 230,
    height: 230,
    borderRadius: Radius.pill,
    opacity: 0.6,
  },
  phone: {
    width: 148,
    height: 260,
    borderRadius: Radius.xl,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  notch: {
    position: 'absolute',
    top: Spacing.three,
    width: 40,
    height: 5,
    borderRadius: Radius.pill,
  },
  floatingBadge: {
    position: 'absolute',
    top: '18%',
    right: '14%',
    width: 44,
    height: 44,
    borderRadius: Radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  footer: {
    flexDirection: 'row',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
  },
  // Pill-shaped, matching the mockup's fully rounded Lewati/Next buttons —
  // Button's default corner radius is a plain rounded rect.
  skipButton: { flexShrink: 0, paddingHorizontal: Spacing.four, borderRadius: Radius.pill },
  nextButton: { flex: 1, borderRadius: Radius.pill },
});
