import DateTimePicker from '@react-native-community/datetimepicker';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { getCoupleStatus } from '../../api/couple';
import {
  CategoryResponse,
  PaymentMethodResponse,
  createExpense,
  createIncome,
  getCategories,
  getPaymentMethods,
} from '../../api/tracker';
import { getApiErrorMessage } from '../../api/errors';
import CategoryChip from '../../components/CategoryChip';
import ToonBadge from '../../components/ToonBadge';
import KeyboardAwareScroll from '../../components/KeyboardAwareScroll';
import Screen from '../../components/Screen';
import ToonButton from '../../components/ToonButton';
import ToonTextField from '../../components/ToonTextField';
import { formInput, formLayout } from '../../theme/form';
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
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [shareWithPartner, setShareWithPartner] = useState(false);

  useFocusEffect(
    useCallback(() => {
      getCategories().then(setCategories).catch(() => {});
      getPaymentMethods().then(setPaymentMethods).catch(() => {});
      getCoupleStatus()
        .then((s) => setCanShare(s.status === 'active' && !!s.partner))
        .catch(() => setCanShare(false));
    }, []),
  );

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
          ...(selectedCardId ? { payment_method_id: selectedCardId } : {}),
          ...(note.trim() ? { note: note.trim() } : {}),
          ...(shareWithPartner ? { share_with_partner: true } : {}),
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
      <View style={[styles.header, { borderBottomColor: theme.colors.borderSoft }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
          <Text style={[styles.close, { color: theme.colors.muted }]}>✕</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.colors.text }]}>Add transaction</Text>
        <View style={{ width: 32 }} />
      </View>

      <KeyboardAwareScroll contentContainerStyle={styles.body}>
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
          <ToonTextField
            placeholder={tab === 'expense' ? 'Description (e.g. Grocery run)' : 'Source (e.g. Salary)'}
            value={description}
            onChangeText={setDescription}
          />

          {/* Category (expense only) */}
          {tab === 'expense' && (
            <View style={styles.catSection}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionLabel, { color: theme.colors.muted }]}>Category</Text>
                <TouchableOpacity
                  onPress={() => navigation.navigate('Categories')}
                  hitSlop={8}
                >
                  <Text style={[styles.manageLink, { color: theme.colors.primary }]}>Manage</Text>
                </TouchableOpacity>
              </View>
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

          {tab === 'expense' && (
            <View style={styles.catSection}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionLabel, { color: theme.colors.muted }]}>Card</Text>
                <TouchableOpacity
                  onPress={() => navigation.navigate('PaymentMethods')}
                  hitSlop={8}
                >
                  <Text style={[styles.manageLink, { color: theme.colors.primary }]}>Manage</Text>
                </TouchableOpacity>
              </View>
              {paymentMethods.length === 0 ? (
                <Text style={[styles.cardHint, { color: theme.colors.muted }]}>
                  Optional — add cards under You → Cards
                </Text>
              ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.catRow}
                >
                  {paymentMethods.map((card) => {
                    const label = card.last_four
                      ? `${card.name} · ${card.last_four}`
                      : card.name;
                    return (
                      <CategoryChip
                        key={card.id}
                        label={label}
                        icon="credit-card"
                        color={card.color}
                        selected={selectedCardId === card.id}
                        compact
                        onPress={() =>
                          setSelectedCardId(selectedCardId === card.id ? null : card.id)
                        }
                      />
                    );
                  })}
                </ScrollView>
              )}
            </View>
          )}

          {tab === 'expense' && canShare ? (
            <TouchableOpacity
              onPress={() => setShareWithPartner((v) => !v)}
              style={[
                styles.shareRow,
                {
                  borderColor: shareWithPartner ? theme.colors.couple : theme.colors.borderSoft,
                  backgroundColor: theme.colors.card,
                },
              ]}
            >
              <Text style={[styles.shareLabel, { color: theme.colors.text }]}>
                Share with partner
              </Text>
              <Text style={{ color: shareWithPartner ? theme.colors.couple : theme.colors.muted }}>
                {shareWithPartner ? '✓' : '○'}
              </Text>
            </TouchableOpacity>
          ) : null}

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
          <ToonTextField
            placeholder="Add a note (optional)"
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
  close: { fontSize: 20, fontWeight: '700', width: 32, textAlign: 'center' },
  title: { fontSize: 16, fontWeight: '800' },
  body: { padding: 20, gap: formLayout.fieldGap },
  tabRow: { flexDirection: 'row', borderRadius: 12, overflow: 'hidden' },
  tabBtn: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  tabLabel: { fontSize: 15, fontWeight: '800' },
  amountWrap: { alignItems: 'center', paddingVertical: 8 },
  amountInput: { fontSize: 52, fontWeight: '900', textAlign: 'center', minWidth: 200 },
  catSection: { gap: 8 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionLabel: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
  manageLink: { fontSize: 12, fontWeight: '800' },
  cardHint: { fontSize: 13, fontWeight: '600' },
  catRow: { gap: 8, paddingRight: 8 },
  shareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: formInput.borderRadius,
    borderWidth: formInput.borderWidthFocused,
    paddingHorizontal: formInput.paddingHorizontal,
    paddingVertical: formInput.paddingVertical,
  },
  shareLabel: { fontSize: 15, fontWeight: '700' },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: formInput.borderRadius,
    borderWidth: formInput.borderWidth,
    paddingHorizontal: formInput.paddingHorizontal,
    paddingVertical: formInput.paddingVertical,
  },
  dateText: { fontSize: 15, fontWeight: '600' },
  addBtn: { marginTop: 8 },
});
