import { router, useLocalSearchParams } from 'expo-router';
import { Alert } from 'react-native';

import { CategoryForm } from '@/components/category/CategoryForm';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { useCategories } from '@/features/category/useCategories';
import type { CreateCategoryInput } from '@/features/category/categoryRepository';

export default function EditCategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { categories, updateCategory, removeCategory } = useCategories();
  const category = categories.find((item) => item.id === id);

  if (!category) {
    return null;
  }

  const handleSubmit = async (input: CreateCategoryInput) => {
    try {
      await updateCategory(category.id, input);
      router.back();
    } catch (error) {
      // Switching the type is refused while transactions or budgets use it.
      Alert.alert(
        'Tidak bisa disimpan',
        error instanceof Error ? error.message : 'Kategori gagal disimpan.'
      );
    }
  };

  const handleDelete = () => {
    Alert.alert('Hapus Kategori', `Yakin mau hapus "${category.name}"?`, [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          try {
            await removeCategory(category.id);
            router.back();
          } catch (error) {
            // Deletion is refused while transactions or budgets still use it.
            Alert.alert(
              'Tidak bisa dihapus',
              error instanceof Error ? error.message : 'Kategori gagal dihapus.'
            );
          }
        },
      },
    ]);
  };

  return (
    <Screen>
      <ScreenHeader title="Edit Kategori" subtitle={category.name} onBack={() => router.back()} />
      <CategoryForm
        initialValues={{
          name: category.name,
          icon: category.icon,
          color: category.color,
          type: category.type,
        }}
        submitLabel="Update Kategori"
        onSubmit={handleSubmit}
        onDelete={handleDelete}
      />
    </Screen>
  );
}
