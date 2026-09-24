import { useEffect, useState, type ReactNode } from 'react';

import { getLockout, verifyPin } from '@/features/security/pinStore';
import { PinPad } from './PinPad';

export interface PinVerifyProps {
  title: string;
  subtitle?: string;
  onVerified: () => void;
  footer?: ReactNode;
}

function formatCountdown(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/**
 * Asks for the PIN and checks it, including the wait after too many wrong
 * guesses. The wait lives in the store, so it is still running after a restart —
 * this reads it on open rather than assuming a clean slate.
 */
export function PinVerify({ title, subtitle, onVerified, footer }: PinVerifyProps) {
  const [error, setError] = useState<string | null>(null);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const locked = lockedUntil > now;

  useEffect(() => {
    let alive = true;
    getLockout()
      .then((state) => {
        if (alive) {
          setLockedUntil(state.lockedUntil);
          setNow(Date.now());
        }
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!locked) {
      return;
    }
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [locked]);

  const handleComplete = async (pin: string) => {
    try {
      const result = await verifyPin(pin);
      if (result.ok) {
        setError(null);
        onVerified();
        return;
      }
      setNow(Date.now());
      setLockedUntil(result.lockedUntil);
      setError('PIN salah');
    } catch {
      setError('Tidak bisa memeriksa PIN. Coba lagi.');
    }
  };

  return (
    <PinPad
      title={title}
      subtitle={subtitle}
      error={
        locked
          ? `Terlalu banyak percobaan. Coba lagi dalam ${formatCountdown(lockedUntil - now)}`
          : error
      }
      disabled={locked}
      onComplete={handleComplete}
      footer={footer}
    />
  );
}
