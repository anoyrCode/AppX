import { router, useLocalSearchParams } from 'expo-router';
import { Alert } from 'react-native';

import { TransactionForm } from '@/components/transaction/TransactionForm';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { useCategories } from '@/features/category/useCategories';
import { useTransactions } from '@/features/transaction/useTransactions';
import { useWallets } from '@/features/wallet/useWallets';
import { formatAmountInput } from '@/lib/parseAmount';
import type { CreateTransactionInput } from '@/features/transaction/transactionRepository';

export default function EditTransactionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { transactions, updateTransaction, removeTransaction } = useTransactions();
  const { wallets } = useWallets();
  const { categories } = useCategories();
  const transaction = transactions.find((item) => item.id === id);

  if (!transaction) {
    return null;
  }

  const handleSubmit = async (input: CreateTransactionInput) => {
    await updateTransaction(transaction.id, input);
    router.back();
  };

  const handleDelete = () => {
    Alert.alert('Hapus Transaksi', 'Transaksi ini akan dihapus permanen.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await removeTransaction(transaction.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <Screen>
      <ScreenHeader
        title="Detail Transaksi"
        subtitle="Ubah atau hapus catatan ini"
        onBack={() => router.back()}
      />
      <TransactionForm
        wallets={wallets.map((wallet) => ({ id: wallet.id, label: wallet.name }))}
        categories={categories.map((category) => ({
          id: category.id,
          label: category.name,
          color: category.color,
          type: category.type,
        }))}
        initialValues={{
          amount: formatAmountInput(transaction.amount),
          type: transaction.type,
          categoryId: transaction.categoryId,
          walletId: transaction.walletId,
          note: transaction.note ?? '',
          occurredAt: transaction.occurredAt,
        }}
        submitLabel="Update Transaksi"
        onSubmit={handleSubmit}
        onDelete={handleDelete}
      />
    </Screen>
  );
}
