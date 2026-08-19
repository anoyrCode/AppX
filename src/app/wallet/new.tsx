import { router } from 'expo-router';
import { View } from 'react-native';
import { useWallets } from '@/features/wallet/useWallets';
import { WalletForm } from '@/components/wallet/WalletForm';
import type { CreateWalletInput } from '@/features/wallet/walletRepository';

export default function NewWalletScreen() {
  const { createWallet } = useWallets();

  const handleSubmit = async (input: CreateWalletInput) => {
    await createWallet(input);
    router.back();
  };

  return (
    <View style={{ flex: 1 }}>
      <WalletForm submitLabel="Simpan Wallet" onSubmit={handleSubmit} />
    </View>
  );
}
