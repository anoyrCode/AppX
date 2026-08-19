import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { CategoryListItem } from '@/components/category/CategoryListItem';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useCategories } from '@/features/category/useCategories';
import { useTheme } from '@/hooks/use-theme';
import type { Category, CategoryType } from '@/features/category/categoryRepository';

const TYPE_OPTIONS: { value: CategoryType; label: string }[] = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
];

export default function CategoryScreen() {
  const theme = useTheme();
  const { byType, loading } = useCategories();
  const [type, setType] = useState<CategoryType>('expense');

  const visible = byType(type);

  const handlePressCategory = (category: Category) => {
    router.push({ pathname: '/category/[id]', params: { id: category.id } });
  };

  return (
    <Screen>
      <ScreenHeader
        title="Kategori"
        subtitle="Atur kategori transaksi"
        onBack={() => router.back()}
      />

      <View style={styles.switch}>
        <SegmentedControl options={TYPE_OPTIONS} value={type} onChange={setType} />
      </View>

      <FlatList
        data={visible}
        keyExtractor={(category) => category.id}
        renderItem={({ item }) => <CategoryListItem category={item} onPress={handlePressCategory} />}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          loading ? null : (
            <View style={styles.empty}>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>Belum ada kategori</Text>
              <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>
                Tambahkan kategori untuk mengelompokkan transaksi.
              </Text>
            </View>
          )
        }
        ListFooterComponent={
          <Button
            testID="category-add-button"
            label="+ Tambah Kategori"
            variant="ghost"
            onPress={() => router.push('/category/new')}
            style={styles.addButton}
          />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  switch: { paddingBottom: Spacing.three },
  listContent: { gap: Spacing.two, paddingBottom: BottomTabInset + Spacing.four },
  empty: { alignItems: 'center', gap: Spacing.one, paddingVertical: Spacing.five },
  emptyTitle: { fontSize: 16, fontWeight: '600' },
  emptyBody: { fontSize: 13, textAlign: 'center', maxWidth: 260, lineHeight: 19 },
  addButton: { marginTop: Spacing.two },
});
