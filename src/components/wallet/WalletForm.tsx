import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, useColorScheme, View } from 'react-native';
import { Colors, Spacing } from '@/constants/theme';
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
  onSubmit: (input: CreateWalletInput) => void;
  onDelete?: () => void;
}

export function WalletForm({ initialValues, submitLabel, onSubmit, onDelete }: WalletFormProps) {
  const colors = Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
  const [name, setName] = useState(initialValues?.name ?? '');
  const [type, setType] = useState<WalletType>(initialValues?.type ?? 'cash');
  const [balanceText, setBalanceText] = useState(initialValues?.initialBalance ?? '0');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = () => {
    if (name.trim().length === 0) {
      setError('Nama wallet wajib diisi');
      return;
    }
    const initialBalance = Number(balanceText);
    if (Number.isNaN(initialBalance)) {
      setError('Saldo awal harus berupa angka');
      return;
    }
    setError(null);
    onSubmit({ name: name.trim(), type, initialBalance });
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.text }]}>Nama Wallet</Text>
      <TextInput
        testID="wallet-form-name"
        value={name}
        onChangeText={setName}
        style={[styles.input, { borderColor: colors.border, color: colors.text }]}
        placeholder="mis. BCA Main Account"
        placeholderTextColor={colors.textSecondary}
      />

      <Text style={[styles.label, { color: colors.text }]}>Jenis</Text>
      <View style={styles.typeRow}>
        {WALLET_TYPES.map((option) => (
          <Pressable
            key={option.value}
            testID={`wallet-form-type-${option.value}`}
            onPress={() => setType(option.value)}
            style={[
              styles.typeOption,
              { borderColor: colors.border },
              type === option.value && { backgroundColor: colors.primary },
            ]}>
            <Text style={{ color: type === option.value ? colors.background : colors.text }}>
              {option.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={[styles.label, { color: colors.text }]}>Saldo Awal</Text>
      <TextInput
        testID="wallet-form-balance"
        value={balanceText}
        onChangeText={setBalanceText}
        keyboardType="numeric"
        style={[styles.input, { borderColor: colors.border, color: colors.text }]}
        placeholder="0"
        placeholderTextColor={colors.textSecondary}
      />

      {error && <Text style={styles.error}>{error}</Text>}

      <Pressable
        testID="wallet-form-submit"
        onPress={handleSubmit}
        style={[styles.submitButton, { backgroundColor: colors.primary }]}>
        <Text style={styles.submitText}>{submitLabel}</Text>
      </Pressable>

      {onDelete && (
        <Pressable testID="wallet-form-delete" onPress={onDelete} style={styles.deleteButton}>
          <Text style={styles.deleteText}>Hapus Wallet</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: Spacing.three, gap: Spacing.two },
  label: { fontSize: 14, fontWeight: '600' },
  input: { borderWidth: 1, borderRadius: Spacing.two, padding: Spacing.two, fontSize: 16 },
  typeRow: { flexDirection: 'row', gap: Spacing.two, flexWrap: 'wrap' },
  typeOption: {
    borderWidth: 1,
    borderRadius: Spacing.five,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
  },
  error: { color: '#E53935' },
  submitButton: { padding: Spacing.three, borderRadius: Spacing.two, alignItems: 'center', marginTop: Spacing.two },
  submitText: { color: '#FFFFFF', fontWeight: '700' },
  deleteButton: { padding: Spacing.three, alignItems: 'center' },
  deleteText: { color: '#E53935', fontWeight: '600' },
});
