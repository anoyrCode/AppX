import { router } from 'expo-router';

import { CategoryForm } from '@/components/category/CategoryForm';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { useCategories } from '@/features/category/useCategories';
import type { CreateCategoryInput } from '@/features/category/categoryRepository';

export default function NewCategoryScreen() {
  const { createCategory } = useCategories();

  const handleSubmit = async (input: CreateCategoryInput) => {
    await createCategory(input);
    router.back();
  };

  return (
    <Screen>
      <ScreenHeader
        title="Tambah Kategori"
        subtitle="Buat kategori baru"
        onBack={() => router.back()}
      />
      <CategoryForm submitLabel="Simpan Kategori" onSubmit={handleSubmit} />
    </Screen>
  );
}
