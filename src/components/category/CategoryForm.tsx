import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { TextField } from '@/components/ui/text-field';
import { Radius, Spacing } from '@/constants/theme';
import { CATEGORY_COLORS, CATEGORY_ICONS, withAlpha } from '@/features/category/categoryOptions';
import { useSubmitGuard } from '@/hooks/use-submit-guard';
import { useTabBarHeight } from '@/hooks/use-tab-bar-height';
import { useTheme } from '@/hooks/use-theme';
import type { CategoryType, CreateCategoryInput } from '@/features/category/categoryRepository';

const TYPE_OPTIONS: { value: CategoryType; label: string }[] = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
];

export interface CategoryFormValues {
  name: string;
  icon: string;
  color: string;
  type: CategoryType;
}

export interface CategoryFormProps {
  initialValues?: CategoryFormValues;
  submitLabel: string;
  onSubmit: (input: CreateCategoryInput) => void | Promise<void>;
  onDelete?: () => void;
}

export function CategoryForm({ initialValues, submitLabel, onSubmit, onDelete }: CategoryFormProps) {
  const theme = useTheme();
  const tabBarHeight = useTabBarHeight();
  const submit = useSubmitGuard();
  const [name, setName] = useState(initialValues?.name ?? '');
  const [icon, setIcon] = useState(initialValues?.icon ?? CATEGORY_ICONS[0]);
  const [color, setColor] = useState(initialValues?.color ?? CATEGORY_COLORS[0]);
  const [type, setType] = useState<CategoryType>(initialValues?.type ?? 'expense');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = () => {
    if (name.trim().length === 0) {
      setError('Nama kategori wajib diisi');
      return;
    }
    setError(null);
    void submit(() => onSubmit({ name: name.trim(), icon, color, type }));
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + Spacing.four }]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <View style={styles.preview}>
        <View style={[styles.previewBadge, { backgroundColor: withAlpha(color, 0.14) }]}>
          <Ionicons name={icon as keyof typeof Ionicons.glyphMap} size={30} color={color} />
        </View>
        <Text style={[styles.previewName, { color: theme.text }]}>
          {name.trim().length > 0 ? name.trim() : 'Kategori baru'}
        </Text>
      </View>

      <TextField
        testID="category-form-name"
        label="Nama Kategori"
        value={name}
        onChangeText={setName}
        error={error}
        placeholder="mis. Kopi"
      />

      <View style={styles.group}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>Tipe</Text>
        <SegmentedControl options={TYPE_OPTIONS} value={type} onChange={setType} />
      </View>

      <View style={styles.group}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>Ikon</Text>
        <View style={styles.optionGrid}>
          {CATEGORY_ICONS.map((option) => {
            const selected = option === icon;
            return (
              <Pressable
                key={option}
                testID={`category-form-icon-${option}`}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setIcon(option)}
                style={[
                  styles.iconOption,
                  {
                    backgroundColor: selected ? withAlpha(color, 0.16) : theme.surfaceMuted,
                    borderColor: selected ? color : 'transparent',
                  },
                ]}>
                <Ionicons name={option} size={20} color={selected ? color : theme.textSecondary} />
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.group}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>Warna</Text>
        <View style={styles.optionGrid}>
          {CATEGORY_COLORS.map((option) => {
            const selected = option === color;
            return (
              <Pressable
                key={option}
                testID={`category-form-color-${option}`}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setColor(option)}
                style={[
                  styles.colorOption,
                  { backgroundColor: option, borderColor: selected ? theme.text : 'transparent' },
                ]}
              />
            );
          })}
        </View>
      </View>

      <Button
        testID="category-form-submit"
        label={submitLabel}
        onPress={handleSubmit}
        style={styles.submit}
      />

      {onDelete && (
        <Button
          testID="category-form-delete"
          label="Hapus Kategori"
          variant="danger"
          onPress={onDelete}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { gap: Spacing.three },
  preview: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.two },
  previewBadge: {
    width: 64,
    height: 64,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewName: { fontSize: 16, fontWeight: '600' },
  group: { gap: Spacing.two },
  label: { fontSize: 13, fontWeight: '600' },
  optionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  iconOption: {
    width: 46,
    height: 46,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorOption: {
    width: 38,
    height: 38,
    borderRadius: Radius.pill,
    borderWidth: 2.5,
  },
  submit: { marginTop: Spacing.two },
});
