import { router, useLocalSearchParams } from 'expo-router';
import { Alert } from 'react-native';

import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { WalletForm } from '@/components/wallet/WalletForm';
import { useWallets } from '@/features/wallet/useWallets';
import { formatAmountInput } from '@/lib/parseAmount';
import type { CreateWalletInput } from '@/features/wallet/walletRepository';

export default function EditWalletScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { wallets, updateWallet, removeWallet } = useWallets();
  const wallet = wallets.find((item) => item.id === id);

  if (!wallet) {
    return null;
  }

  const handleSubmit = async (input: CreateWalletInput) => {
    await updateWallet(wallet.id, input);
    router.back();
  };

  const handleDelete = () => {
    Alert.alert('Hapus Wallet', `Yakin mau hapus "${wallet.name}"?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await removeWallet(wallet.id);
            router.back();
          } catch (error) {
            // Deletion is refused when the wallet still holds transactions.
            // Without surfacing it the button would appear to do nothing.
            Alert.alert(
              'Tidak bisa dihapus',
              error instanceof Error ? error.message : 'Wallet gagal dihapus.'
            );
          }
        },
      },
    ]);
  };

  return (
    <Screen>
      <ScreenHeader title="Edit Wallet" subtitle={wallet.name} onBack={() => router.back()} />
      <WalletForm
        initialValues={{
          name: wallet.name,
          type: wallet.type,
          initialBalance: formatAmountInput(wallet.initialBalance),
        }}
        submitLabel="Update Wallet"
        onSubmit={handleSubmit}
        onDelete={handleDelete}
      />
    </Screen>
  );
}
