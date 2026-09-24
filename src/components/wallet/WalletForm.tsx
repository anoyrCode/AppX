import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { Radius, Spacing } from '@/constants/theme';
import { useSubmitGuard } from '@/hooks/use-submit-guard';
import { useTabBarHeight } from '@/hooks/use-tab-bar-height';
import { useTheme } from '@/hooks/use-theme';
import { parseAmount } from '@/lib/parseAmount';
import type { CreateWalletInput, WalletType } from '@/features/wallet/walletRepository';

const WALLET_TYPES: { value: WalletType; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank', label: 'Bank' },
  { value: 'ewallet', label: 'E-Wallet' },
  { value: 'credit_card', label: 'Kartu Kredit' },
];

export interface WalletFormValues {
  name: string;
  type: WalletType;
  initialBalance: string;
}

export interface WalletFormProps {
  initialValues?: WalletFormValues;
  submitLabel: string;
  onSubmit: (input: CreateWalletInput) => void | Promise<void>;
  onDelete?: () => void;
}

export function WalletForm({ initialValues, submitLabel, onSubmit, onDelete }: WalletFormProps) {
  const theme = useTheme();
  const tabBarHeight = useTabBarHeight();
  const submit = useSubmitGuard();
  const [name, setName] = useState(initialValues?.name ?? '');
  const [type, setType] = useState<WalletType>(initialValues?.type ?? 'cash');
  const [balanceText, setBalanceText] = useState(initialValues?.initialBalance ?? '0');
  const [nameError, setNameError] = useState<string | null>(null);
  const [balanceError, setBalanceError] = useState<string | null>(null);

  const handleSubmit = () => {
    if (name.trim().length === 0) {
      setNameError('Nama wallet wajib diisi');
      setBalanceError(null);
      return;
    }
    const initialBalance = parseAmount(balanceText);
    if (initialBalance === null) {
      setNameError(null);
      setBalanceError('Saldo awal harus berupa angka');
      return;
    }
    setNameError(null);
    setBalanceError(null);
    void submit(() => onSubmit({ name: name.trim(), type, initialBalance }));
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + Spacing.four }]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <TextField
        testID="wallet-form-name"
        label="Nama Wallet"
        value={name}
        onChangeText={setName}
        error={nameError}
        placeholder="mis. BCA Main Account"
      />

      <View style={styles.typeGroup}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>Jenis</Text>
        <View style={styles.typeRow}>
          {WALLET_TYPES.map((option) => {
            const selected = type === option.value;
            return (
              <Pressable
                key={option.value}
                testID={`wallet-form-type-${option.value}`}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setType(option.value)}
                style={[
                  styles.typeChip,
                  {
                    backgroundColor: selected ? theme.primary : theme.surfaceMuted,
                  },
                ]}>
                <Text
                  style={[
                    styles.typeChipLabel,
                    { color: selected ? '#FFFFFF' : theme.textSecondary },
                  ]}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <TextField
        testID="wallet-form-balance"
        label="Saldo Awal"
        value={balanceText}
        onChangeText={setBalanceText}
        keyboardType="numeric"
        error={balanceError}
        placeholder="0"
      />

      <Button testID="wallet-form-submit" label={submitLabel} onPress={handleSubmit} style={styles.submit} />

      {onDelete && (
        <Button testID="wallet-form-delete" label="Hapus Wallet" variant="danger" onPress={onDelete} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: Spacing.three,
  },
  label: { fontSize: 13, fontWeight: '600' },
  typeGroup: { gap: Spacing.two },
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  typeChip: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
  },
  typeChipLabel: { fontSize: 14, fontWeight: '600' },
  submit: { marginTop: Spacing.two },
});
