import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { TransactionListItem } from '@/components/transaction/TransactionListItem';
import { Card } from '@/components/ui/card';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Screen } from '@/components/ui/screen';
import { StatTile } from '@/components/ui/stat-tile';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useBudgets } from '@/features/budget/useBudgets';
import { useCategories } from '@/features/category/useCategories';
import { summariseTransactions } from '@/features/transaction/summariseTransactions';
import { useTransactions } from '@/features/transaction/useTransactions';
import { useWallets } from '@/features/wallet/useWallets';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/lib/formatCurrency';
import { greetingForHour } from '@/lib/greeting';
import { monthKey } from '@/lib/month';
import type { Transaction } from '@/features/transaction/transactionRepository';

/** How many transactions the dashboard previews before linking to full history. */
const RECENT_LIMIT = 5;

export default function HomeScreen() {
  const theme = useTheme();
  const { totalBalance } = useWallets();
  const { transactions, loading } = useTransactions();
  const { categories } = useCategories();

  const { totalBudget, totalSpent, totalRemaining } = useBudgets(monthKey(new Date()));

  const summary = useMemo(() => summariseTransactions(transactions, new Date()), [transactions]);
  const recent = transactions.slice(0, RECENT_LIMIT);

  const budgetPercent = totalBudget === 0 ? 0 : Math.round((totalSpent / totalBudget) * 100);
  const budgetTone = budgetPercent > 100 ? 'over' : budgetPercent >= 80 ? 'warning' : 'safe';

  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories]
  );

  const expenseCaption =
    summary.expenseChangePercent === null
      ? undefined
      : summary.expenseChangePercent >= 0
        ? `${summary.expenseChangePercent}% dari bulan lalu`
        : `${Math.abs(summary.expenseChangePercent)}% lebih hemat`;

  const handlePressTransaction = (transaction: Transaction) => {
    router.push({ pathname: '/transaction/[id]', params: { id: transaction.id } });
  };

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <Text style={[styles.greeting, { color: theme.text }]}>
          {greetingForHour(new Date().getHours())}
        </Text>

        <Card style={[styles.balanceCard, { backgroundColor: theme.primary }]}>
          <Text style={styles.balanceLabel}>Total Balance</Text>
          <Text style={styles.balanceAmount}>{formatCurrency(totalBalance)}</Text>
        </Card>

        {/* Three tiles in one row, matching mockup layar 7 (Income / Expense /
            Budget Left). */}
        <View style={styles.statRow}>
          <StatTile label="Pemasukan" value={formatCurrency(summary.income)} tone="income" />
          <StatTile
            label="Pengeluaran"
            value={formatCurrency(summary.expense)}
            tone="expense"
            caption={expenseCaption}
          />
          <StatTile
            label="Sisa Budget"
            value={totalBudget === 0 ? '—' : formatCurrency(totalRemaining)}
            tone={totalBudget === 0 ? 'neutral' : totalRemaining < 0 ? 'expense' : 'income'}
            caption={totalBudget === 0 ? 'belum diatur' : undefined}
          />
        </View>

        <Pressable
          testID="home-budget-card"
          accessibilityRole="button"
          onPress={() => router.push('/budget/index')}>
          <Card style={styles.budgetCard}>
            <View style={styles.budgetHeader}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Budget bulan ini</Text>
              <Ionicons name="chevron-forward" size={16} color={theme.textSecondary} />
            </View>
            {totalBudget === 0 ? (
              <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
                Belum ada budget. Tetapkan limit per kategori.
              </Text>
            ) : (
              <>
                <ProgressBar percent={budgetPercent} tone={budgetTone} />
                <View style={styles.budgetFooter}>
                  <Text style={[styles.budgetMeta, { color: theme.textSecondary }]}>
                    {formatCurrency(totalSpent)} dari {formatCurrency(totalBudget)}
                  </Text>
                  <Text
                    style={[
                      styles.budgetMeta,
                      { color: totalRemaining < 0 ? theme.expense : theme.textSecondary },
                    ]}>
                    {totalRemaining < 0
                      ? `Lewat ${formatCurrency(Math.abs(totalRemaining))}`
                      : `Sisa ${formatCurrency(totalRemaining)}`}
                  </Text>
                </View>
              </>
            )}
          </Card>
        </Pressable>

        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Transaksi Terakhir</Text>
          <Pressable
            testID="home-see-all-transactions"
            accessibilityRole="button"
            onPress={() => router.push('/transaction/index')}
            style={styles.seeAll}>
            <Text style={[styles.seeAllLabel, { color: theme.primary }]}>Lihat semua</Text>
            <Ionicons name="chevron-forward" size={14} color={theme.primary} />
          </Pressable>
        </View>

        {recent.length === 0 && !loading ? (
          <Card style={styles.empty}>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>Belum ada transaksi</Text>
            <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
              Catat yang pertama lewat tombol + di tengah navigasi bawah.
            </Text>
          </Card>
        ) : (
          <View style={styles.recentList}>
            {recent.map((transaction) => {
              const category = categoryById.get(transaction.categoryId);
              return (
                <TransactionListItem
                  key={transaction.id}
                  transaction={transaction}
                  categoryName={category?.name ?? 'Tanpa kategori'}
                  categoryColor={category?.color ?? theme.textSecondary}
                  categoryIcon={category?.icon ?? 'ellipsis-horizontal'}
                  walletName=""
                  onPress={handlePressTransaction}
                />
              );
            })}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: BottomTabInset + Spacing.four,
  },
  greeting: { fontSize: 22, fontWeight: '700', letterSpacing: -0.4 },
  balanceCard: { gap: Spacing.one, paddingVertical: Spacing.four },
  balanceLabel: { color: '#FFFFFFCC', fontSize: 13, fontWeight: '500' },
  balanceAmount: { color: '#FFFFFF', fontSize: 30, fontWeight: '700', letterSpacing: -0.8 },
  statRow: { flexDirection: 'row', gap: Spacing.two },
  budgetCard: { gap: Spacing.two },
  budgetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  budgetFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  budgetMeta: { fontSize: 12, fontWeight: '500' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  seeAll: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  seeAllLabel: { fontSize: 13, fontWeight: '600' },
  recentList: { gap: Spacing.two },
  empty: { gap: Spacing.one, alignItems: 'center', paddingVertical: Spacing.four },
  emptyTitle: { fontSize: 15, fontWeight: '600' },
  emptyBody: { fontSize: 13, textAlign: 'center', lineHeight: 19, maxWidth: 260 },
});
