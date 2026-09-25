import { router, useLocalSearchParams } from 'expo-router';
import { Alert, StyleSheet, Text } from 'react-native';

import { BillForm } from '@/components/bill/BillForm';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Spacing } from '@/constants/theme';
import { useBills } from '@/features/bill/useBills';
import { useSubmitGuard } from '@/hooks/use-submit-guard';
import { useTheme } from '@/hooks/use-theme';
import { formatDate } from '@/lib/formatDate';
import { formatAmountInput } from '@/lib/parseAmount';
import type { CreateBillInput } from '@/features/bill/billRepository';

export default function EditBillScreen() {
  const theme = useTheme();
  const params = useLocalSearchParams<{ id: string }>();
  const { progress, updateBill, removeBill, markPaid } = useBills();
  // A second payment would advance a recurring bill one cycle further,
  // silently skipping one the user never paid.
  const submitPayment = useSubmitGuard();

  const item = progress.find((entry) => entry.bill.id === params.id);

  if (!item) {
    return null;
  }

  const handleSubmit = async (input: CreateBillInput) => {
    await updateBill(item.bill.id, input);
    router.back();
  };

  const handleDelete = () => {
    Alert.alert('Hapus Tagihan', `Tagihan ${item.bill.name} akan dihapus.`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await removeBill(item.bill.id);
          router.back();
        },
      },
    ]);
  };

  const handleMarkPaid = () => {
    void submitPayment(() => markPaid(item.bill.id));
  };

  return (
    <Screen>
      <ScreenHeader
        title="Edit Tagihan"
        subtitle={`Jatuh tempo ${formatDate(item.nextDueDate)}`}
        onBack={() => router.back()}
      />

      {item.status !== 'paid' && (
        <Card style={styles.payCard}>
          <Text style={[styles.payTitle, { color: theme.text }]}>Belum ditandai lunas</Text>
          <Button testID="bill-mark-paid" label="Tandai Lunas" onPress={handleMarkPaid} />
        </Card>
      )}

      <BillForm
        initialValues={{
          name: item.bill.name,
          amount: formatAmountInput(item.bill.amount),
          dueDate: item.bill.dueDate,
          recurrence: item.bill.recurrence,
          recurrenceEndDate: item.bill.recurrenceEndDate,
          maxPayments: item.bill.maxPayments != null ? String(item.bill.maxPayments) : '',
        }}
        submitLabel="Update Tagihan"
        onSubmit={handleSubmit}
        onDelete={handleDelete}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  payCard: { gap: Spacing.two, marginBottom: Spacing.three, alignItems: 'flex-start' },
  payTitle: { fontSize: 14, fontWeight: '600' },
});
