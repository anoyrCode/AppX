import { useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { IconBadge } from '@/components/ui/icon-badge';
import { Spacing } from '@/constants/theme';
import { deviceHasScreenLock, verifyDeviceOwner } from '@/features/security/deviceAuth';
import { hasPin, setPin } from '@/features/security/pinStore';
import { useTheme } from '@/hooks/use-theme';
import { PinCreate } from './PinCreate';
import { PinVerify } from './PinVerify';

export interface LockScreenProps {
  onUnlocked: () => void;
  /** Sits over the running app instead of standing alone. */
  overlay?: boolean;
}

/**
 * The PIN screen, and the way back in when the PIN is forgotten: the phone's own
 * lock proves ownership, then a new PIN is set. No data is touched either way.
 */
export function LockScreen({ onUnlocked, overlay = false }: LockScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [recovering, setRecovering] = useState(false);
  const [pinMissing, setPinMissing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // A PIN pad that can never be beaten is worse than no lock at all: if the
  // stored PIN has gone missing, go straight to recovery.
  useEffect(() => {
    let alive = true;
    hasPin()
      .then((present) => {
        if (alive && !present) {
          setPinMissing(true);
        }
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  // Underneath the cover the app is still running, and the Android back button
  // would navigate it; closing the app is what a lock screen should do instead.
  useEffect(() => {
    if (!overlay) {
      return;
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      BackHandler.exitApp();
      return true;
    });
    return () => subscription.remove();
  }, [overlay]);

  const startRecovery = async () => {
    if (!(await deviceHasScreenLock())) {
      setNotice(
        'HP ini tidak punya kunci layar, jadi PIN tidak bisa dipulihkan dari sini. Atur kunci layar di pengaturan HP, atau pasang ulang AppX (data akan hilang kecuali kamu punya backup).'
      );
      return;
    }
    if (await verifyDeviceOwner('Verifikasi untuk mengatur ulang PIN AppX')) {
      setNotice(null);
      setRecovering(true);
      return;
    }
    setNotice('Verifikasi gagal atau dibatalkan.');
  };

  const handleNewPin = async (pin: string) => {
    await setPin(pin);
    onUnlocked();
  };

  return (
    <View
      testID="lock-screen"
      accessibilityViewIsModal
      style={[
        overlay ? StyleSheet.absoluteFill : styles.fill,
        {
          backgroundColor: theme.background,
          paddingTop: insets.top + Spacing.four,
          paddingBottom: insets.bottom + Spacing.four,
        },
      ]}>
      <View style={styles.brand}>
        <IconBadge name="lock-closed-outline" />
        <Text style={[styles.brandTitle, { color: theme.text }]}>AppX terkunci</Text>
      </View>

      {recovering ? (
        <PinCreate title="Buat PIN baru" onCreated={handleNewPin} />
      ) : pinMissing ? (
        <View style={styles.missing}>
          <Text style={[styles.missingTitle, { color: theme.text }]}>PIN tidak ditemukan</Text>
          <Text style={[styles.missingBody, { color: theme.textSecondary }]}>
            Verifikasi dengan kunci layar HP untuk membuat PIN baru. Datamu tidak berubah.
          </Text>
          <Button testID="lock-recover" label="Verifikasi & buat PIN baru" onPress={startRecovery} />
        </View>
      ) : (
        <PinVerify
          title="Masukkan PIN"
          onVerified={onUnlocked}
          footer={
            <Pressable
              testID="lock-forgot"
              accessibilityRole="button"
              hitSlop={12}
              onPress={startRecovery}>
              <Text style={[styles.forgot, { color: theme.primary }]}>Lupa PIN?</Text>
            </Pressable>
          }
        />
      )}

      {notice ? (
        <Text testID="lock-notice" style={[styles.notice, { color: theme.expense }]}>
          {notice}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  brand: { alignItems: 'center', gap: Spacing.two },
  brandTitle: { fontSize: 16, fontWeight: '600' },
  forgot: { fontSize: 14, fontWeight: '600', paddingTop: Spacing.two },
  missing: {
    flex: 1,
    justifyContent: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  missingTitle: { fontSize: 20, fontWeight: '700', textAlign: 'center' },
  missingBody: { fontSize: 14, lineHeight: 21, textAlign: 'center' },
  notice: { fontSize: 13, lineHeight: 19, textAlign: 'center', paddingHorizontal: Spacing.four },
});
