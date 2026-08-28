import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { TransactionListItem } from '@/components/transaction/TransactionListItem';
import { Card } from '@/components/ui/card';
import { Gradient } from '@/components/ui/gradient';
import { ListState } from '@/components/ui/list-state';
import { PressableScale } from '@/components/ui/pressable-scale';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Screen } from '@/components/ui/screen';
import { StatTile, StatTileRow } from '@/components/ui/stat-tile';
import { Spacing } from '@/constants/theme';
import { useBudgets } from '@/features/budget/useBudgets';
import { useCategories } from '@/features/category/useCategories';
import { summariseTransactions } from '@/features/transaction/summariseTransactions';
import { useTransactions } from '@/features/transaction/useTransactions';
import { useWallets } from '@/features/wallet/useWallets';
import { useTabBarHeight } from '@/hooks/use-tab-bar-height';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/lib/formatCurrency';
import { greetingForHour } from '@/lib/greeting';
import { monthKey } from '@/lib/month';
import type { Transaction } from '@/features/transaction/transactionRepository';

/** How many transactions the dashboard previews before linking to full history. */
const RECENT_LIMIT = 5;

/**
 * The mockup's quick actions, kept in place but visibly unavailable.
 *
 * All four belong to later phases — Send and Receive are wallet transfers the
 * PRD never scoped, Scan is receipt OCR in Fase 3+, Quick Capture is Fase 2.
 * They are drawn muted and badged, and tapping one says so rather than
 * quietly doing nothing, which is how a button earns the right to sit here
 * without working.
 */
const QUICK_ACTIONS: { id: string; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'send', label: 'Send', icon: 'arrow-up-circle-outline' },
  { id: 'receive', label: 'Receive', icon: 'arrow-down-circle-outline' },
  { id: 'scan', label: 'Scan', icon: 'scan-outline' },
  { id: 'capture', label: 'Quick Capture', icon: 'mic-outline' },
];

export default function HomeScreen() {
  const theme = useTheme();
  const tabBarHeight = useTabBarHeight();
  const { totalBalance } = useWallets();
  const { transactions, loading } = useTransactions();
  const { categories } = useCategories();

  const { totalBudget, totalSpent, totalRemaining } = useBudgets(monthKey(new Date()));

  const summary = useMemo(() => summariseTransactions(transactions, new Date()), [transactions]);
  const recent = transactions.slice(0, RECENT_LIMIT);

  // How much this month's activity moved the balance. Measured against where
  // the balance stood before it, which is today's total minus this month's
  // net — null when there was nothing to grow from, since a percentage
  // against zero says nothing.
  const balanceBeforeThisMonth = totalBalance - summary.net;
  const balanceChangePercent =
    balanceBeforeThisMonth === 0
      ? null
      : Math.round((summary.net / Math.abs(balanceBeforeThisMonth)) * 100);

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

  const handleQuickAction = (label: string) => {
    Alert.alert(
      `${label} belum tersedia`,
      'Fitur ini masuk tahap berikutnya. Untuk sekarang, catat transaksi lewat tombol + di tengah navigasi bawah.'
    );
  };

  const handlePressTransaction = (transaction: Transaction) => {
    router.push({ pathname: '/transaction/[id]', params: { id: transaction.id } });
  };

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + Spacing.four }]}>
        <View style={styles.header}>
          {/* Decorative only — Fase 1 has no accounts, so there is no one to
              show here beyond a placeholder. */}
          <View style={[styles.avatar, { backgroundColor: theme.primarySoft }]}>
            <Ionicons name="person" size={20} color={theme.primary} />
          </View>
          <Text style={[styles.greeting, { color: theme.text }]}>
            {greetingForHour(new Date().getHours())}
          </Text>
          <PressableScale
            testID="home-bell"
            accessibilityRole="button"
            accessibilityLabel="Tagihan mendatang"
            onPress={() => router.push('/bills')}
            style={[styles.bell, { backgroundColor: theme.surfaceMuted }]}>
            <Ionicons name="notifications-outline" size={18} color={theme.text} />
          </PressableScale>
        </View>

        <Card style={styles.balanceCard} padded={false}>
          <Gradient
            colors={[theme.primary, theme.primaryStrong]}
            start={{ x: 0.15, y: 0 }}
            end={{ x: 0.95, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <Text style={styles.balanceLabel}>Total Balance</Text>
          <Text style={styles.balanceAmount}>{formatCurrency(totalBalance)}</Text>
          {balanceChangePercent !== null && (
            <View style={styles.balanceChange}>
              <Ionicons
                name={balanceChangePercent >= 0 ? 'arrow-up' : 'arrow-down'}
                size={13}
                color="#FFFFFFDD"
              />
              <Text style={styles.balanceChangeLabel}>
                {Math.abs(balanceChangePercent)}% dari bulan lalu
              </Text>
            </View>
          )}
        </Card>

        {/* Three tiles in one row, matching mockup layar 7 (Income / Expense /
            Budget Left). */}
        <StatTileRow>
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
        </StatTileRow>

        <View style={styles.quickBlock}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Quick Actions</Text>
          <View style={styles.quickRow}>
            {QUICK_ACTIONS.map((action) => (
              <PressableScale
                key={action.id}
                testID={`home-quick-${action.id}`}
                accessibilityRole="button"
                accessibilityLabel={`${action.label} — belum tersedia`}
                onPress={() => handleQuickAction(action.label)}
                style={styles.quickItem}>
                <View style={[styles.quickIcon, { backgroundColor: theme.surfaceMuted }]}>
                  <Ionicons name={action.icon} size={22} color={theme.textSecondary} />
                </View>
                <Text style={[styles.quickLabel, { color: theme.textSecondary }]}>{action.label}</Text>
                <View style={[styles.quickBadge, { backgroundColor: theme.surfaceMuted }]}>
                  <Text style={[styles.quickBadgeLabel, { color: theme.textSecondary }]}>Segera</Text>
                </View>
              </PressableScale>
            ))}
          </View>
        </View>

        <Pressable
          testID="home-budget-card"
          accessibilityRole="button"
          onPress={() => router.push('/budget')}>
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
            onPress={() => router.push('/transaction')}
            style={styles.seeAll}>
            <Text style={[styles.seeAllLabel, { color: theme.primary }]}>Lihat semua</Text>
            <Ionicons name="chevron-forward" size={14} color={theme.primary} />
          </Pressable>
        </View>

        {recent.length === 0 ? (
          <Card>
            <ListState
              loading={loading}
              icon="receipt-outline"
              title="Belum ada transaksi"
              body="Catat yang pertama lewat tombol + di tengah navigasi bawah."
            />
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
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  avatar: { width: 40, height: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  bell: { width: 36, height: 36, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  greeting: { flex: 1, fontSize: 20, fontWeight: '700', letterSpacing: -0.4 },
  balanceCard: {
    gap: Spacing.one,
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
    // The gradient is painted by an absolutely-filled child, so the card has
    // to clip it to its own rounded corners.
    overflow: 'hidden',
  },
  balanceLabel: { color: '#FFFFFFCC', fontSize: 13, fontWeight: '500' },
  balanceAmount: { color: '#FFFFFF', fontSize: 30, fontWeight: '700', letterSpacing: -0.8 },
  balanceChange: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  balanceChangeLabel: { color: '#FFFFFFDD', fontSize: 12, fontWeight: '600' },
  quickBlock: { gap: Spacing.two },
  quickRow: { flexDirection: 'row', justifyContent: 'space-between' },
  quickItem: { flex: 1, alignItems: 'center', gap: 6, opacity: 0.55 },
  quickIcon: { width: 48, height: 48, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  quickLabel: { fontSize: 11, fontWeight: '600', textAlign: 'center' },
  quickBadge: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: 999 },
  quickBadgeLabel: { fontSize: 9, fontWeight: '700', textTransform: 'uppercase' },
  budgetCard: { gap: Spacing.two },
  budgetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  budgetFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  budgetMeta: { fontSize: 12, fontWeight: '500' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  seeAll: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  seeAllLabel: { fontSize: 13, fontWeight: '600' },
  recentList: { gap: Spacing.two },
  // Left-aligned to sit under the card's own left-aligned heading; it was
  // borrowed from a centred empty state and read as misaligned here.
  emptyBody: { fontSize: 13, lineHeight: 19 },
});
