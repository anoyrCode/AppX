import { router } from 'expo-router';

import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { WalletForm } from '@/components/wallet/WalletForm';
import { useWallets } from '@/features/wallet/useWallets';
import type { CreateWalletInput } from '@/features/wallet/walletRepository';

export default function NewWalletScreen() {
  const { createWallet } = useWallets();

  const handleSubmit = async (input: CreateWalletInput) => {
    await createWallet(input);
    router.back();
  };

  return (
    <Screen>
      <ScreenHeader
        title="Tambah Wallet"
        subtitle="Catat sumber dana baru"
        onBack={() => router.back()}
      />
      <WalletForm submitLabel="Simpan Wallet" onSubmit={handleSubmit} />
    </Screen>
  );
}
