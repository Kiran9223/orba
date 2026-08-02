import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  CategoryResponse,
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from '../../api/tracker';
import { getApiErrorMessage } from '../../api/errors';
import CategoryChip from '../../components/CategoryChip';
import CategoryIcon, { CATEGORY_EMOJI, CATEGORY_ICON_KEYS } from '../../components/CategoryIcon';
import KeyboardAwareScroll from '../../components/KeyboardAwareScroll';
import Screen from '../../components/Screen';
import ToonButton from '../../components/ToonButton';
import ToonTextField from '../../components/ToonTextField';
import { categoryColor } from '../../constants/categoryColors';
import { formLayout } from '../../theme/form';
import { useTheme } from '../../theme';

const PICKER_COLORS = ['#44CC88', '#FFB830', '#FF8C42', '#A78BFA', '#FF6B6B', '#E879F9', '#3FEFCF', '#5B9EFF', '#7CDB6F', '#7C6FF7'];

export default function CategoriesScreen({ navigation }: any) {
  const theme = useTheme();
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<string>(CATEGORY_ICON_KEYS[0] ?? 'dots-circle');
  const [color, setColor] = useState(PICKER_COLORS[0]);

  const load = useCallback(() => {
    setLoading(true);
    getCategories()
      .then(setCategories)
      .catch(() => Alert.alert('Error', 'Could not load categories.'))
      .finally(() => setLoading(false));
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setIcon(CATEGORY_ICON_KEYS[0] ?? 'dots-circle');
    setColor(PICKER_COLORS[0]);
  };

  const startEdit = (cat: CategoryResponse) => {
    if (cat.is_default) return;
    setEditingId(cat.id);
    setName(cat.name);
    setIcon(cat.icon);
    setColor(cat.color);
  };

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert('Missing name', 'Give this category a name (e.g. Pets).');
      return;
    }
    setSaving(true);
    try {
      const payload = { name: trimmed, icon, color };
      if (editingId) {
        await updateCategory(editingId, payload);
      } else {
        await createCategory(payload);
      }
      resetForm();
      load();
    } catch (err: unknown) {
      Alert.alert('Error', getApiErrorMessage(err, 'Could not save category.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (cat: CategoryResponse) => {
    Alert.alert(
      'Delete category?',
      `"${cat.name}" will be removed. Expenses using it become uncategorized.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteCategory(cat.id);
              if (editingId === cat.id) resetForm();
              load();
            } catch (err: unknown) {
              Alert.alert('Error', getApiErrorMessage(err, 'Could not delete category.'));
            }
          },
        },
      ],
    );
  };

  const builtIn = categories.filter((c) => c.is_default);
  const custom = categories.filter((c) => !c.is_default);

  const renderRow = (cat: CategoryResponse) => {
    const tint = categoryColor(cat.name, cat.color);
    const readOnly = cat.is_default;

    return (
      <TouchableOpacity
        key={cat.id}
        onPress={() => startEdit(cat)}
        onLongPress={() => !readOnly && handleDelete(cat)}
        style={[
          styles.row,
          {
            backgroundColor: theme.colors.card,
            borderColor: editingId === cat.id ? tint : theme.colors.borderSoft,
            opacity: readOnly ? 0.9 : 1,
          },
        ]}
      >
        <CategoryIcon icon={cat.icon} color={tint} size={36} />
        <View style={styles.rowInfo}>
          <Text style={[styles.rowName, { color: theme.colors.text }]}>{cat.name}</Text>
          {readOnly ? (
            <Text style={[styles.rowMeta, { color: theme.colors.muted }]}>Built-in</Text>
          ) : null}
        </View>
        {readOnly ? null : (
          <Text style={[styles.chevron, { color: theme.colors.muted }]}>›</Text>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <View style={[styles.header, { borderBottomColor: theme.colors.borderSoft }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
          <Text style={[styles.back, { color: theme.colors.muted }]}>‹</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.colors.text }]}>Categories</Text>
        <View style={{ width: 32 }} />
      </View>

      <KeyboardAwareScroll contentContainerStyle={styles.body}>
        <Text style={[styles.hint, { color: theme.colors.muted }]}>
          Built-in categories cover most spending. Add your own for things like pets, hobbies, or
          subscriptions — AI auto-tag will use them too.
        </Text>

        {builtIn.length > 0 ? (
          <>
            <Text style={[styles.groupTitle, { color: theme.colors.muted }]}>Built-in</Text>
            {builtIn.map(renderRow)}
          </>
        ) : null}

        {custom.length > 0 ? (
          <>
            <Text style={[styles.groupTitle, { color: theme.colors.muted }]}>Your categories</Text>
            {custom.map(renderRow)}
          </>
        ) : null}

        {!loading && custom.length === 0 ? (
          <Text style={[styles.empty, { color: theme.colors.muted }]}>
            No custom categories yet. Add one below.
          </Text>
        ) : null}

        <View style={[styles.form, { borderTopColor: theme.colors.borderSoft }]}>
          <Text style={[styles.formTitle, { color: theme.colors.text }]}>
            {editingId ? 'Edit category' : 'Add category'}
          </Text>
          <ToonTextField
            placeholder="Name (e.g. Pets)"
            value={name}
            onChangeText={setName}
          />
          <Text style={[styles.sectionLabel, { color: theme.colors.muted }]}>Icon</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.iconRow}>
            {CATEGORY_ICON_KEYS.map((key) => (
              <TouchableOpacity
                key={key}
                onPress={() => setIcon(key)}
                style={[
                  styles.iconPick,
                  {
                    borderColor: icon === key ? theme.colors.primary : theme.colors.borderSoft,
                    backgroundColor: theme.colors.card,
                  },
                ]}
              >
                <Text style={styles.iconEmoji}>{CATEGORY_EMOJI[key]}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <Text style={[styles.sectionLabel, { color: theme.colors.muted }]}>Color</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.colorRow}>
            {PICKER_COLORS.map((c) => (
              <TouchableOpacity
                key={c}
                onPress={() => setColor(c)}
                style={[
                  styles.colorSwatch,
                  { backgroundColor: c, borderColor: color === c ? theme.colors.text : 'transparent' },
                ]}
              />
            ))}
          </ScrollView>
          <View style={styles.previewRow}>
            <CategoryChip
              label={name.trim() || 'Preview'}
              color={color}
              icon={icon}
              compact
              selected
            />
          </View>
          <ToonButton
            label={editingId ? 'Save changes' : 'Add category'}
            onPress={handleSave}
            loading={saving}
            style={styles.saveBtn}
          />
          {editingId ? (
            <>
              <ToonButton
                label="Cancel edit"
                onPress={resetForm}
                color={theme.colors.muted}
                style={styles.cancelBtn}
              />
              <ToonButton
                label="Delete category"
                onPress={() => {
                  const cat = categories.find((c) => c.id === editingId);
                  if (cat) handleDelete(cat);
                }}
                color={theme.colors.expense}
                style={styles.deleteBtn}
              />
            </>
          ) : null}
        </View>
      </KeyboardAwareScroll>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  back: { fontSize: 28, fontWeight: '700', width: 32 },
  title: { fontSize: 16, fontWeight: '800' },
  body: { padding: 20, gap: formLayout.fieldGap, paddingBottom: 40 },
  hint: { fontSize: 13, fontWeight: '600', lineHeight: 18 },
  groupTitle: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 12,
  },
  rowInfo: { flex: 1, gap: 2 },
  rowName: { fontSize: 15, fontWeight: '800' },
  rowMeta: { fontSize: 11, fontWeight: '600' },
  chevron: { fontSize: 22, fontWeight: '700' },
  empty: { fontSize: 14, fontWeight: '600', textAlign: 'center', paddingVertical: 8 },
  form: { marginTop: 8, paddingTop: 16, borderTopWidth: 1, gap: formLayout.fieldGap },
  formTitle: { fontSize: 15, fontWeight: '800' },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  iconRow: { gap: 8 },
  iconPick: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconEmoji: { fontSize: 22 },
  colorRow: { gap: 10 },
  colorSwatch: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2.5,
  },
  previewRow: { flexDirection: 'row' },
  saveBtn: { marginTop: 4 },
  cancelBtn: { marginTop: -4 },
  deleteBtn: { marginTop: -4 },
});
