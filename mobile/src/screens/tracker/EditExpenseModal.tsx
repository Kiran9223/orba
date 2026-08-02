import DateTimePicker from '@react-native-community/datetimepicker';
import { RouteProp, useFocusEffect, useRoute } from '@react-navigation/native';
import React, { useCallback, useMemo, useState } from 'react';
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
import { getApiErrorMessage } from '../../api/errors';
import {
  CategoryResponse,
  PaymentMethodResponse,
  getCategories,
  getPaymentMethods,
  updateExpense,
} from '../../api/tracker';
import CategoryChip from '../../components/CategoryChip';
import KeyboardAwareScroll from '../../components/KeyboardAwareScroll';
import Screen from '../../components/Screen';
import ToonButton from '../../components/ToonButton';
import ToonTextField from '../../components/ToonTextField';
import { TrackerStackParamList } from '../../navigation/TrackerNavigator';
import { categoryColor } from '../../constants/categoryColors';
import { formInput, formLayout } from '../../theme/form';
import { useTheme } from '../../theme';

type Route = RouteProp<TrackerStackParamList, 'EditExpenseModal'>;

function cardLabel(card: PaymentMethodResponse) {
  const base = card.last_four ? `${card.name} · ${card.last_four}` : card.name;
  return card.is_active ? base : `${base} (archived)`;
}

export default function EditExpenseModal({ navigation }: any) {
  const theme = useTheme();
  const { expense } = useRoute<Route>().params;

  const [amount, setAmount] = useState(String(expense.amount));
  const [description, setDescription] = useState(expense.description);
  const [note, setNote] = useState(expense.note ?? '');
  const [date, setDate] = useState(new Date(expense.date));
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedCatId, setSelectedCatId] = useState<string | null>(expense.category_id);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(
    expense.payment_method_id,
  );
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodResponse[]>([]);
  const [loading, setLoading] = useState(false);

  useFocusEffect(
    useCallback(() => {
      getCategories().then(setCategories).catch(() => {});
      getPaymentMethods({ includeInactive: true }).then(setPaymentMethods).catch(() => {});
    }, []),
  );

  const cardsForPicker = useMemo(() => {
    const active = paymentMethods.filter((m) => m.is_active);
    const archivedSelected = paymentMethods.find(
      (m) => m.id === selectedCardId && !m.is_active,
    );
    return archivedSelected ? [...active, archivedSelected] : active;
  }, [paymentMethods, selectedCardId]);

  const formatDate = (d: Date) =>
    d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const formatISODate = (d: Date) => d.toISOString().split('T')[0];

  const handleSave = async () => {
    const parsed = parseFloat(amount);
    if (isNaN(parsed) || parsed <= 0) {
      Alert.alert('Invalid amount', 'Please enter a valid amount.');
      return;
    }
    if (!description.trim()) {
      Alert.alert('Missing description', 'Please add a description.');
      return;
    }
    setLoading(true);
    try {
      await updateExpense(expense.id, {
        amount: parsed,
        description: description.trim(),
        date: formatISODate(date),
        category_id: selectedCatId,
        payment_method_id: selectedCardId,
        note: note.trim() || null,
      });
      navigation.goBack();
    } catch (err: unknown) {
      Alert.alert('Error', getApiErrorMessage(err, 'Could not save changes.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <View style={[styles.header, { borderBottomColor: theme.colors.borderSoft }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
          <Text style={[styles.close, { color: theme.colors.muted }]}>✕</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.colors.text }]}>Edit expense</Text>
        <View style={{ width: 32 }} />
      </View>

      <KeyboardAwareScroll contentContainerStyle={styles.body}>
        <View style={styles.amountWrap}>
          <TextInput
            style={[styles.amountInput, { color: theme.colors.expense }]}
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            placeholder="0.00"
            placeholderTextColor={`${theme.colors.expense}55`}
          />
        </View>

        <ToonTextField
          placeholder="Description"
          value={description}
          onChangeText={setDescription}
        />

        <View style={styles.catSection}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionLabel, { color: theme.colors.muted }]}>Category</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Categories')} hitSlop={8}>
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
                onPress={() => setSelectedCatId(selectedCatId === cat.id ? null : cat.id)}
              />
            ))}
          </ScrollView>
        </View>

        <View style={styles.catSection}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionLabel, { color: theme.colors.muted }]}>Card</Text>
            <TouchableOpacity onPress={() => navigation.navigate('PaymentMethods')} hitSlop={8}>
              <Text style={[styles.manageLink, { color: theme.colors.primary }]}>Manage</Text>
            </TouchableOpacity>
          </View>
          {cardsForPicker.length === 0 ? (
            <Text style={[styles.cardHint, { color: theme.colors.muted }]}>
              No active cards — add one under You → Cards
            </Text>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.catRow}
            >
              {cardsForPicker.map((card) => (
                <CategoryChip
                  key={card.id}
                  label={cardLabel(card)}
                  icon="credit-card"
                  color={card.color}
                  selected={selectedCardId === card.id}
                  compact
                  onPress={() => {
                    if (!card.is_active && selectedCardId !== card.id) return;
                    setSelectedCardId(selectedCardId === card.id ? null : card.id);
                  }}
                />
              ))}
            </ScrollView>
          )}
        </View>

        <TouchableOpacity
          onPress={() => setShowDatePicker(true)}
          style={[
            styles.dateRow,
            { borderColor: theme.colors.borderSoft, backgroundColor: theme.colors.card },
          ]}
        >
          <Text style={{ fontSize: 18, marginRight: 8 }}>📅</Text>
          <Text style={[styles.dateText, { color: theme.colors.text }]}>{formatDate(date)}</Text>
        </TouchableOpacity>

        {showDatePicker ? (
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
        ) : null}

        <ToonTextField
          placeholder="Note (optional)"
          value={note}
          onChangeText={setNote}
        />

        <ToonButton
          label="Save changes"
          onPress={handleSave}
          loading={loading}
          color={theme.colors.expense}
          style={styles.saveBtn}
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
  amountWrap: { alignItems: 'center', paddingVertical: 8 },
  amountInput: { fontSize: 52, fontWeight: '900', textAlign: 'center', minWidth: 200 },
  catSection: { gap: 8 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  manageLink: { fontSize: 12, fontWeight: '800' },
  cardHint: { fontSize: 13, fontWeight: '600' },
  catRow: { gap: 8, paddingRight: 8 },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: formInput.borderRadius,
    borderWidth: formInput.borderWidth,
    paddingHorizontal: formInput.paddingHorizontal,
    paddingVertical: formInput.paddingVertical,
  },
  dateText: { fontSize: 15, fontWeight: '600' },
  saveBtn: { marginTop: 8 },
});
