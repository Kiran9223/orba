import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  BudgetStatusResponse,
  CategoryResponse,
  createBudget,
  deleteBudget,
  getBudgetStatus,
  getCategories,
} from '../../api/tracker';
import AmountText from '../../components/AmountText';
import CategoryIcon from '../../components/CategoryIcon';
import MonthSelector from '../../components/MonthSelector';
import CategoryChip from '../../components/CategoryChip';
import Screen from '../../components/Screen';
import ToonButton from '../../components/ToonButton';
import ToonCard from '../../components/ToonCard';
import { categoryColor } from '../../constants/categoryColors';
import { useTheme } from '../../theme';

const now = new Date();

const PERIODS = ['monthly', 'weekly'];

export default function BudgetScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const showBack = navigation.canGoBack();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [budgets, setBudgets] = useState<BudgetStatusResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [newCatId, setNewCatId] = useState<string | null>(null);
  const [newLimit, setNewLimit] = useState('');
  const [newPeriod, setNewPeriod] = useState('monthly');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [b, c] = await Promise.all([
        getBudgetStatus(month, year),
        getCategories(),
      ]);
      setBudgets(b);
      setCategories(c);
    } catch {
      // keep stale
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const handleDelete = (id: string) => {
    Alert.alert('Delete budget?', 'This budget will be removed.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteBudget(id);
            setBudgets((prev) => prev.filter((b) => b.id !== id));
          } catch {
            Alert.alert('Error', 'Could not delete budget.');
          }
        },
      },
    ]);
  };

  const handleCreate = async () => {
    if (!newCatId) { Alert.alert('Select a category'); return; }
    const limit = parseFloat(newLimit);
    if (isNaN(limit) || limit <= 0) { Alert.alert('Enter a valid amount'); return; }
    setSaving(true);
    try {
      await createBudget({ category_id: newCatId, amount_limit: limit, period: newPeriod });
      setShowModal(false);
      setNewCatId(null);
      setNewLimit('');
      setNewPeriod('monthly');
      load();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.detail ?? 'Could not create budget.');
    } finally {
      setSaving(false);
    }
  };

  const barColor = (pct: number) => {
    if (pct >= 100) return theme.colors.expense;
    if (pct >= 70) return theme.colors.warning;
    return theme.colors.primary;
  };

  return (
    <Screen>
      {showBack ? (
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={[styles.back, { color: theme.colors.primary }]}>← Back</Text>
          </TouchableOpacity>
          <Text style={[styles.screenTitle, { color: theme.colors.text }]}>
            Plan & budgets
          </Text>
        </View>
      ) : null}
      <MonthSelector
        month={month}
        year={year}
        onChange={(m, y) => { setMonth(m); setYear(y); }}
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={theme.colors.primary} />
        </View>
      ) : budgets.length === 0 ? (
        <View style={styles.center}>
          <Text style={[styles.emptyText, { color: theme.colors.muted }]}>
            No budgets set yet
          </Text>
          <ToonButton
            label="Set your first budget"
            onPress={() => setShowModal(true)}
            style={styles.emptyBtn}
          />
        </View>
      ) : (
        <FlatList
          data={budgets}
          keyExtractor={(b) => b.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <ToonCard
              accent={item.is_over_budget ? theme.colors.expense : theme.colors.primary}
              style={styles.budgetCard}
            >
              <View style={styles.cardHeader}>
                <CategoryIcon
                  icon={item.category_icon}
                  color={categoryColor(item.category_name, item.category_color)}
                  size={40}
                />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={[styles.catName, { color: theme.colors.text }]}>
                    {item.category_name}
                  </Text>
                  <View style={styles.amountsRow}>
                    <AmountText amount={item.amount_spent} type="expense" fontSize={14} />
                    <Text style={[styles.slash, { color: theme.colors.muted }]}> / </Text>
                    <AmountText amount={item.amount_limit} type="neutral" fontSize={14} />
                  </View>
                </View>
                <TouchableOpacity onPress={() => handleDelete(item.id)} hitSlop={12}>
                  <Text style={{ color: theme.colors.muted, fontSize: 18 }}>✕</Text>
                </TouchableOpacity>
              </View>

              <View style={[styles.track, { backgroundColor: theme.colors.borderSoft }]}>
                <View
                  style={[
                    styles.fill,
                    {
                      backgroundColor: barColor(item.percentage_used),
                      width: `${Math.min(item.percentage_used, 100)}%`,
                    },
                  ]}
                />
              </View>

              <Text
                style={[
                  styles.status,
                  { color: item.is_over_budget ? theme.colors.expense : theme.colors.income },
                ]}
              >
                {item.is_over_budget ? 'Over budget!' : `On track ✓`}
                {' '}·{' '}
                {item.percentage_used.toFixed(0)}%
              </Text>
            </ToonCard>
          )}
        />
      )}

      {/* FAB */}
      {budgets.length > 0 && (
        <TouchableOpacity
          style={[
            styles.fab,
            { backgroundColor: theme.colors.primary, borderColor: theme.colors.outline },
            theme.shadow(theme.colors.outline),
          ]}
          onPress={() => setShowModal(true)}
          activeOpacity={0.85}
        >
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>
      )}

      {/* Add budget modal */}
      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.sheet, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.sheetTitle, { color: theme.colors.text }]}>New budget</Text>

            <Text style={[styles.sheetLabel, { color: theme.colors.muted }]}>Category</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.catScroll}
            >
              {categories.map((cat) => (
                <CategoryChip
                  key={cat.id}
                  label={cat.name}
                  icon={cat.icon}
                  color={categoryColor(cat.name, cat.color)}
                  selected={newCatId === cat.id}
                  onPress={() => setNewCatId(cat.id)}
                />
              ))}
            </ScrollView>

            <Text style={[styles.sheetLabel, { color: theme.colors.muted }]}>Limit amount</Text>
            <TextInput
              style={[
                styles.sheetInput,
                { backgroundColor: theme.colors.card, color: theme.colors.text,
                  borderColor: theme.colors.borderSoft },
              ]}
              placeholder="e.g. 500"
              placeholderTextColor={theme.colors.muted}
              value={newLimit}
              onChangeText={setNewLimit}
              keyboardType="decimal-pad"
            />

            <Text style={[styles.sheetLabel, { color: theme.colors.muted }]}>Period</Text>
            <View style={styles.periodRow}>
              {PERIODS.map((p) => (
                <TouchableOpacity
                  key={p}
                  onPress={() => setNewPeriod(p)}
                  style={[
                    styles.periodChip,
                    {
                      backgroundColor:
                        newPeriod === p ? theme.colors.primary : theme.colors.card,
                      borderColor: newPeriod === p ? theme.colors.outline : theme.colors.borderSoft,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.periodText,
                      {
                        color: newPeriod === p
                          ? theme.colors.onPrimary
                          : theme.colors.text,
                      },
                    ]}
                  >
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.sheetBtns}>
              <ToonButton
                label="Cancel"
                onPress={() => setShowModal(false)}
                color={theme.colors.borderSoft}
                textColor={theme.colors.text}
                style={{ flex: 1 }}
              />
              <ToonButton
                label="Save"
                onPress={handleCreate}
                loading={saving}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 12,
  },
  back: { fontSize: 16, fontWeight: '700' },
  screenTitle: { fontSize: 20, fontWeight: '900', flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  list: { padding: 16, paddingBottom: 100, gap: 12 },
  budgetCard: {},
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  catName: { fontSize: 15, fontWeight: '800' },
  amountsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  slash: { fontSize: 13 },
  track: { height: 10, borderRadius: 5, overflow: 'hidden', marginBottom: 8 },
  fill: { height: 10, borderRadius: 5 },
  status: { fontSize: 12, fontWeight: '700' },
  emptyText: { fontSize: 16, fontWeight: '600', marginBottom: 20 },
  emptyBtn: { minWidth: 220 },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabText: { fontSize: 28, fontWeight: '900', lineHeight: 32, color: '#0E0F1A' },
  modalOverlay: {
    flex: 1,
    backgroundColor: '#00000066',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    gap: 12,
  },
  sheetTitle: { fontSize: 18, fontWeight: '900', marginBottom: 4 },
  sheetLabel: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
  catScroll: { marginBottom: 4, gap: 8, paddingRight: 8 },
  sheetInput: {
    borderRadius: 12,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    fontWeight: '600',
  },
  periodRow: { flexDirection: 'row', gap: 8 },
  periodChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  periodText: { fontSize: 13, fontWeight: '700' },
  sheetBtns: { flexDirection: 'row', gap: 12, marginTop: 8 },
});
