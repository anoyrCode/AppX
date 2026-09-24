import { useState } from 'react';

import { PIN_LENGTH } from '@/features/security/pinFormat';
import { PinPad } from './PinPad';

export interface PinCreateProps {
  title?: string;
  onCreated: (pin: string) => void | Promise<void>;
}

/** Two entries: the PIN, then the same PIN again, so a slip of the finger is caught. */
export function PinCreate({ title = 'Buat PIN', onCreated }: PinCreateProps) {
  const [first, setFirst] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleComplete = async (pin: string) => {
    if (first === null) {
      setFirst(pin);
      setError(null);
      return;
    }
    if (pin !== first) {
      setFirst(null);
      setError('PIN tidak sama. Coba lagi dari awal.');
      return;
    }
    try {
      await onCreated(pin);
    } catch {
      setFirst(null);
      setError('PIN gagal disimpan. Coba lagi.');
    }
  };

  return (
    <PinPad
      title={first === null ? title : 'Ulangi PIN'}
      subtitle={first === null ? `${PIN_LENGTH} angka` : 'Masukkan PIN yang sama sekali lagi'}
      error={error}
      onComplete={handleComplete}
    />
  );
}
