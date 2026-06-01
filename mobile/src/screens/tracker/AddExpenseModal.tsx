import DateTimePicker from '@react-native-community/datetimepicker';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  CategoryResponse,
  createExpense,
  createIncome,
  getCategories,
} from '../../api/tracker';
import { getApiErrorMessage } from '../../api/errors';
import CategoryChip from '../../components/CategoryChip';
import ToonBadge from '../../components/ToonBadge';
import Screen from '../../components/Screen';
import ToonButton from '../../components/ToonButton';
import { categoryColor } from '../../constants/categoryColors';
import { useTheme } from '../../theme';

export default function AddExpenseModal({ navigation }: any) {
  const theme = useTheme();
  const [tab, setTab] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedCatId, setSelectedCatId] = useState<string | null>(null);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getCategories().then(setCategories).catch(() => {});
  }, []);

  const formatDate = (d: Date) =>
    d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const formatISODate = (d: Date) => d.toISOString().split('T')[0];

  const handleAdd = async () => {
    const parsed = parseFloat(amount);
    if (isNaN(parsed) || parsed <= 0) {
      Alert.alert('Invalid amount', 'Please enter a valid amount.');
      return;
    }
    if (!description.trim() && tab === 'expense') {
      Alert.alert('Missing description', 'Please add a description.');
      return;
    }
    setLoading(true);
    try {
      if (tab === 'expense') {
        await createExpense({
          amount: parsed,
          description: description.trim() || 'Income',
          date: formatISODate(date),
          ...(selectedCatId ? { category_id: selectedCatId } : {}),
          ...(note.trim() ? { note: note.trim() } : {}),
        });
      } else {
        await createIncome({
          amount: parsed,
          source: description.trim() || 'Income',
          date: formatISODate(date),
          ...(note.trim() ? { note: note.trim() } : {}),
        });
      }
      navigation.goBack();
    } catch (err: unknown) {
      Alert.alert('Error', getApiErrorMessage(err, 'Could not save. Try again.'));
    } finally {
      setLoading(false);
    }
  };

  const tabActiveColor = tab === 'expense' ? theme.colors.expense : theme.colors.income;

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: theme.colors.borderSoft }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
            <Text style={[styles.close, { color: theme.colors.muted }]}>✕</Text>
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.colors.text }]}>Add transaction</Text>
          <View style={{ width: 32 }} />
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          {/* Tab toggle */}
          <View style={[styles.tabRow, { backgroundColor: theme.colors.surface }]}>
            {(['expense', 'income'] as const).map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => setTab(t)}
                style={[
                  styles.tabBtn,
                  tab === t && {
                    borderBottomWidth: 2.5,
                    borderBottomColor: t === 'expense' ? theme.colors.expense : theme.colors.income,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabLabel,
                    {
                      color:
                        tab === t
                          ? t === 'expense'
                            ? theme.colors.expense
                            : theme.colors.income
                          : theme.colors.muted,
                    },
                  ]}
                >
                  {t === 'expense' ? 'Expense' : 'Income'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Amount */}
          <View style={styles.amountWrap}>
            <TextInput
              style={[styles.amountInput, { color: tabActiveColor }]}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={`${tabActiveColor}55`}
            />
          </View>

          {/* Description */}
          <TextInput
            style={[
              styles.input,
              { backgroundColor: theme.colors.card, color: theme.colors.text,
                borderColor: theme.colors.borderSoft },
            ]}
            placeholder={tab === 'expense' ? 'Description (e.g. Grocery run)' : 'Source (e.g. Salary)'}
            placeholderTextColor={theme.colors.muted}
            value={description}
            onChangeText={setDescription}
          />

          {/* Category (expense only) */}
          {tab === 'expense' && (
            <View style={styles.catSection}>
              <Text style={[styles.sectionLabel, { color: theme.colors.muted }]}>Category</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.catRow}
              >
                {categories.map((cat) => (
                  <CategoryChip
                    key={cat.id}
                    label={cat.name}
                    icon={cat.icon}
                    color={categoryColor(cat.name, cat.color)}
                    selected={selectedCatId === cat.id}
                    compact
                    onPress={() =>
                      setSelectedCatId(selectedCatId === cat.id ? null : cat.id)
                    }
                  />
                ))}
                {selectedCatId === null && (
                  <ToonBadge
                    label="AI auto"
                    color={theme.colors.ai}
                    icon="✦"
                    small
                    selected
                  />
                )}
              </ScrollView>
            </View>
          )}

          {/* Date */}
          <TouchableOpacity
            onPress={() => setShowDatePicker(true)}
            style={[styles.dateRow, { borderColor: theme.colors.borderSoft, backgroundColor: theme.colors.card }]}
          >
            <Text style={{ fontSize: 18, marginRight: 8 }}>📅</Text>
            <Text style={[styles.dateText, { color: theme.colors.text }]}>{formatDate(date)}</Text>
          </TouchableOpacity>

          {showDatePicker && (
            <DateTimePicker
              value={date}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(_, selected) => {
                setShowDatePicker(Platform.OS === 'ios');
                if (selected) setDate(selected);
              }}
              maximumDate={new Date()}
            />
          )}

          {/* Note */}
          <TextInput
            style={[
              styles.input,
              { backgroundColor: theme.colors.card, color: theme.colors.text,
                borderColor: theme.colors.borderSoft },
            ]}
            placeholder="Add a note (optional)"
            placeholderTextColor={theme.colors.muted}
            value={note}
            onChangeText={setNote}
          />

          <ToonButton
            label="Add"
            onPress={handleAdd}
            loading={loading}
            color={tabActiveColor}
            style={styles.addBtn}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  close: { fontSize: 20, fontWeight: '700', width: 32, textAlign: 'center' },
  title: { fontSize: 16, fontWeight: '800' },
  body: { padding: 20, gap: 16 },
  tabRow: { flexDirection: 'row', borderRadius: 12, overflow: 'hidden' },
  tabBtn: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  tabLabel: { fontSize: 15, fontWeight: '800' },
  amountWrap: { alignItems: 'center', paddingVertical: 8 },
  amountInput: { fontSize: 52, fontWeight: '900', textAlign: 'center', minWidth: 200 },
  input: {
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    paddingVertical: 13,
    fontSize: 15,
    fontWeight: '600',
  },
  catSection: { gap: 8 },
  sectionLabel: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
  catRow: { gap: 8, paddingRight: 8 },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  dateText: { fontSize: 15, fontWeight: '600' },
  addBtn: { marginTop: 8 },
});
