import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { ListState } from '@/components/ui/list-state';
import { CategoryListItem } from '@/components/category/CategoryListItem';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Spacing } from '@/constants/theme';
import { useCategories } from '@/features/category/useCategories';
import { useTabBarHeight } from '@/hooks/use-tab-bar-height';
import { useTheme } from '@/hooks/use-theme';
import type { Category, CategoryType } from '@/features/category/categoryRepository';

const TYPE_OPTIONS: { value: CategoryType; label: string }[] = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
];

export default function CategoryScreen() {
  const theme = useTheme();
  const tabBarHeight = useTabBarHeight();
  const { byType, loading } = useCategories();
  const [type, setType] = useState<CategoryType>('expense');

  const visible = byType(type);

  const handlePressCategory = useCallback((category: Category) => {
    router.push({ pathname: '/category/[id]', params: { id: category.id } });
  }, []);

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
        contentContainerStyle={[styles.listContent, { paddingBottom: tabBarHeight + Spacing.four }]}
        ListEmptyComponent={
          <ListState
            loading={loading}
            icon="pricetags-outline"
            title="Belum ada kategori"
            body="Tambahkan kategori untuk mengelompokkan transaksi."
            actionLabel="+ Tambah Kategori"
            onAction={() => router.push('/category/new')}
          />
        }
        ListFooterComponent={
          // The empty state already offers this action, so avoid showing it twice.
          visible.length === 0 ? null : (
            <Button
              testID="category-add-button"
              label="+ Tambah Kategori"
              variant="ghost"
              onPress={() => router.push('/category/new')}
              style={styles.addButton}
            />
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  switch: { paddingBottom: Spacing.three },
  listContent: { gap: Spacing.two },
  addButton: { marginTop: Spacing.two },
});
