import { StyleSheet, Text, useColorScheme, View } from 'react-native';
import { Colors, Spacing } from '@/constants/theme';

export default function AddTransactionScreen() {
  const colors = Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.heading, { color: colors.text }]}>Add Transaction</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: Spacing.three },
  heading: { fontSize: 24, fontWeight: '700' },
});
