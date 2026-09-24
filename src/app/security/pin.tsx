import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';

import { PinCreate } from '@/components/lock/PinCreate';
import { PinVerify } from '@/components/lock/PinVerify';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { useDb } from '@/db/DbProvider';
import { clearPin, setPin } from '@/features/security/pinStore';
import { createAppSettingsRepository } from '@/features/settings/appSettingsRepository';

type Mode = 'create' | 'change' | 'disable';

const HEADERS: Record<Mode, { title: string; subtitle: string }> = {
  create: { title: 'Kunci Aplikasi', subtitle: 'Buat PIN 6 angka' },
  change: { title: 'Ubah PIN', subtitle: 'Konfirmasi PIN lama, lalu buat yang baru' },
  disable: { title: 'Matikan Kunci', subtitle: 'Konfirmasi PIN untuk mematikannya' },
};

export default function PinScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const mode: Mode = params.mode === 'change' || params.mode === 'disable' ? params.mode : 'create';
  const db = useDb();
  const repo = useMemo(() => createAppSettingsRepository(db), [db]);
  const [confirmed, setConfirmed] = useState(false);

  // Saved before the lock is switched on: a lock that is on with no PIN behind
  // it would strand the user, while the other order can at worst leave a PIN
  // that nothing asks for.
  const finishCreate = async (pin: string) => {
    await setPin(pin);
    await repo.update({ appLockEnabled: true });
    router.back();
  };

  const finishChange = async (pin: string) => {
    await setPin(pin);
    router.back();
  };

  // Switched off before the PIN is cleared, for the same reason in reverse.
  const finishDisable = async () => {
    await repo.update({ appLockEnabled: false });
    await clearPin();
    router.back();
  };

  const needsCurrentPin = mode !== 'create' && !confirmed;

  return (
    <Screen>
      <ScreenHeader
        title={HEADERS[mode].title}
        subtitle={HEADERS[mode].subtitle}
        onBack={() => router.back()}
      />
      {needsCurrentPin ? (
        <PinVerify
          title="Masukkan PIN saat ini"
          onVerified={mode === 'disable' ? finishDisable : () => setConfirmed(true)}
        />
      ) : (
        <PinCreate
          title={mode === 'change' ? 'Buat PIN baru' : 'Buat PIN'}
          onCreated={mode === 'change' ? finishChange : finishCreate}
        />
      )}
    </Screen>
  );
}
