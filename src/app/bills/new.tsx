import { router } from 'expo-router';

import { BillForm } from '@/components/bill/BillForm';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { useBills } from '@/features/bill/useBills';
import type { CreateBillInput } from '@/features/bill/billRepository';

export default function NewBillScreen() {
  const { createBill } = useBills();

  const handleSubmit = async (input: CreateBillInput) => {
    await createBill(input);
    router.back();
  };

  return (
    <Screen>
      <ScreenHeader
        title="Tambah Tagihan"
        subtitle="Tagihan atau cicilan baru"
        onBack={() => router.back()}
      />
      <BillForm submitLabel="Simpan Tagihan" onSubmit={handleSubmit} />
    </Screen>
  );
}
