import { Ionicons } from '@expo/vector-icons';
import { useState, type ComponentType } from 'react';
import { Dimensions, Pressable, StyleSheet, Text, View, type ViewProps } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** The hero panel claims most of the upper screen; the rest carries the copy. */
const HERO_HEIGHT_RATIO = 0.46;

type GradientProps = ViewProps & {
  colors: readonly string[];
  start?: { x: number; y: number };
  end?: { x: number; y: number };
};

/**
 * expo-linear-gradient if the build has it, a plain view if not.
 *
 * This screen is the first thing rendered on a fresh install and gates the
 * whole app behind it, so a native module missing here would mean the app
 * never opens at all. A flat panel instead of a graded one is a fair trade
 * against that.
 */
const Gradient: ComponentType<GradientProps> = (() => {
  try {
    return require('expo-linear-gradient').LinearGradient as ComponentType<GradientProps>;
  } catch {
    return ({ colors, start, end, style, ...rest }: GradientProps) => (
      <View style={[style, { backgroundColor: colors[0] }]} {...rest} />
    );
  }
})();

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
  const heroHeight = Dimensions.get('window').height * HERO_HEIGHT_RATIO;

  const handleNext = () => {
    if (isLast) {
      onDone();
      return;
    }
    setIndex((current) => current + 1);
  };

  return (
    <View testID="onboarding" style={[styles.container, { backgroundColor: theme.background }]}>
      <View testID="onboarding-hero" style={[styles.hero, { height: heroHeight }]}>
        <Gradient
          colors={[theme.primary, theme.primaryStrong]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        {/* Concentric rings behind the glyph: enough depth that the panel reads
            as artwork rather than a block of flat colour. */}
        <View style={[styles.ring, styles.ringOuter]} />
        <View style={[styles.ring, styles.ringInner]} />

        <Animated.View
          key={`icon-${index}`}
          entering={FadeIn.duration(320)}
          exiting={FadeOut.duration(160)}
          style={styles.heroIcon}>
          <Ionicons name={slide.icon} size={96} color="#FFFFFF" />
        </Animated.View>

        <View style={[styles.topBar, { paddingTop: insets.top + Spacing.two }]}>
          {index > 0 ? (
            <Pressable
              testID="onboarding-back"
              accessibilityRole="button"
              accessibilityLabel="Kembali"
              hitSlop={12}
              onPress={() => setIndex((current) => current - 1)}>
              <Ionicons name="chevron-back" size={24} color="#FFFFFFDD" />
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
              <Text style={styles.skip}>Lewati</Text>
            </Pressable>
          )}
        </View>
      </View>

      <View style={[styles.body, { paddingBottom: insets.bottom + Spacing.four }]}>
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

        <View style={styles.footer}>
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
                    active ? { backgroundColor: theme.primary, width: 22 } : { backgroundColor: theme.border },
                  ]}
                />
              );
            })}
          </View>

          <Button
            testID="onboarding-next"
            label={isLast ? 'Mulai Sekarang' : 'Berikutnya'}
            onPress={handleNext}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  hero: {
    borderBottomLeftRadius: Radius.xl * 1.6,
    borderBottomRightRadius: Radius.xl * 1.6,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: { position: 'absolute', borderRadius: Radius.pill, borderColor: '#FFFFFF', borderWidth: 1 },
  ringOuter: { width: 300, height: 300, opacity: 0.12 },
  ringInner: { width: 205, height: 205, opacity: 0.18 },
  heroIcon: { alignItems: 'center', justifyContent: 'center' },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
  },
  topBarSpacer: { width: 24 },
  skip: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  body: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.five,
    justifyContent: 'space-between',
  },
  copy: { alignItems: 'center', gap: Spacing.three },
  badge: { paddingVertical: 5, paddingHorizontal: Spacing.three, borderRadius: Radius.pill },
  badgeLabel: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4 },
  title: { fontSize: 26, fontWeight: '700', textAlign: 'center', letterSpacing: -0.5 },
  description: { fontSize: 15, lineHeight: 23, textAlign: 'center' },
  footer: { gap: Spacing.four },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.two },
  dot: { width: 8, height: 8, borderRadius: Radius.pill },
});
