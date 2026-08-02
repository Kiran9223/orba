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
  PaymentMethodResponse,
  createPaymentMethod,
  deletePaymentMethod,
  getPaymentMethods,
  restorePaymentMethod,
  updatePaymentMethod,
} from '../../api/tracker';
import { getApiErrorMessage } from '../../api/errors';
import CategoryChip from '../../components/CategoryChip';
import KeyboardAwareScroll from '../../components/KeyboardAwareScroll';
import Screen from '../../components/Screen';
import ToonButton from '../../components/ToonButton';
import ToonTextField from '../../components/ToonTextField';
import { formLayout } from '../../theme/form';
import { useTheme } from '../../theme';

const CARD_COLORS = ['#EE3333', '#44CC88', '#7C6FF7', '#FF9900', '#FFD966', '#1A1A1A'];

function cardLabel(method: PaymentMethodResponse) {
  return method.last_four ? `${method.name} · ${method.last_four}` : method.name;
}

export default function PaymentMethodsScreen({ navigation }: any) {
  const theme = useTheme();
  const [methods, setMethods] = useState<PaymentMethodResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [lastFour, setLastFour] = useState('');
  const [color, setColor] = useState(CARD_COLORS[2]);

  const load = useCallback(() => {
    setLoading(true);
    getPaymentMethods({ includeInactive: true })
      .then(setMethods)
      .catch(() => Alert.alert('Error', 'Could not load cards.'))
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
    setLastFour('');
    setColor(CARD_COLORS[2]);
  };

  const startEdit = (method: PaymentMethodResponse) => {
    setEditingId(method.id);
    setName(method.name);
    setLastFour(method.last_four ?? '');
    setColor(method.color);
  };

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert('Missing name', 'Give this card a name (e.g. Chase Visa).');
      return;
    }
    if (lastFour && (!/^\d{4}$/.test(lastFour.trim()))) {
      Alert.alert('Invalid digits', 'Last four must be exactly 4 digits.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: trimmed,
        last_four: lastFour.trim() || undefined,
        color,
      };
      if (editingId) {
        await updatePaymentMethod(editingId, {
          ...payload,
          last_four: lastFour.trim() || null,
        });
      } else {
        await createPaymentMethod(payload);
      }
      resetForm();
      load();
    } catch (err: unknown) {
      Alert.alert('Error', getApiErrorMessage(err, 'Could not save card.'));
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = (method: PaymentMethodResponse) => {
    Alert.alert(
      'Archive card?',
      `${cardLabel(method)} will be hidden from new expenses. Past expenses keep this card tag.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Archive',
          style: 'destructive',
          onPress: async () => {
            try {
              await deletePaymentMethod(method.id);
              if (editingId === method.id) resetForm();
              load();
            } catch (err: unknown) {
              Alert.alert('Error', getApiErrorMessage(err, 'Could not archive card.'));
            }
          },
        },
      ],
    );
  };

  const handleRestore = async (method: PaymentMethodResponse) => {
    try {
      await restorePaymentMethod(method.id);
      load();
    } catch (err: unknown) {
      Alert.alert('Error', getApiErrorMessage(err, 'Could not restore card.'));
    }
  };

  const activeMethods = methods.filter((m) => m.is_active);
  const archivedMethods = methods.filter((m) => !m.is_active);

  const renderCardRow = (method: PaymentMethodResponse, archived = false) => (
    <View
      key={method.id}
      style={[
        styles.cardRow,
        {
          backgroundColor: theme.colors.card,
          borderColor: editingId === method.id ? method.color : theme.colors.borderSoft,
          opacity: archived ? 0.85 : 1,
        },
      ]}
    >
      <TouchableOpacity
        style={styles.cardTap}
        onPress={() => startEdit(method)}
        onLongPress={() => !archived && handleArchive(method)}
      >
        <View style={[styles.colorDot, { backgroundColor: method.color }]} />
        <View style={styles.cardInfo}>
          <Text style={[styles.cardName, { color: theme.colors.text }]}>{method.name}</Text>
          {method.last_four ? (
            <Text style={[styles.cardMeta, { color: theme.colors.muted }]}>
              ···· {method.last_four}
            </Text>
          ) : null}
        </View>
        <Text style={[styles.chevron, { color: theme.colors.muted }]}>›</Text>
      </TouchableOpacity>
      {archived ? (
        <TouchableOpacity
          onPress={() => handleRestore(method)}
          style={[styles.restoreBtn, { borderColor: theme.colors.primary }]}
        >
          <Text style={[styles.restoreText, { color: theme.colors.primary }]}>Restore</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <View style={[styles.header, { borderBottomColor: theme.colors.borderSoft }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
          <Text style={[styles.back, { color: theme.colors.muted }]}>‹</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.colors.text }]}>Cards</Text>
        <View style={{ width: 32 }} />
      </View>

      <KeyboardAwareScroll contentContainerStyle={styles.body}>
        <Text style={[styles.hint, { color: theme.colors.muted }]}>
          Tag expenses with the card you used. Archive a card to hide it from new expenses while
          keeping history on past ones.
        </Text>

        {activeMethods.map((method) => renderCardRow(method))}

        {!loading && activeMethods.length === 0 ? (
          <Text style={[styles.empty, { color: theme.colors.muted }]}>
            No active cards. Add one below.
          </Text>
        ) : null}

        {archivedMethods.length > 0 ? (
          <>
            <Text style={[styles.archivedTitle, { color: theme.colors.muted }]}>Archived</Text>
            {archivedMethods.map((method) => renderCardRow(method, true))}
          </>
        ) : null}

        <View style={[styles.form, { borderTopColor: theme.colors.borderSoft }]}>
          <Text style={[styles.formTitle, { color: theme.colors.text }]}>
            {editingId ? 'Edit card' : 'Add card'}
          </Text>
          <ToonTextField
            placeholder="Name (e.g. Amex Gold)"
            value={name}
            onChangeText={setName}
          />
          <ToonTextField
            placeholder="Last 4 digits (optional)"
            value={lastFour}
            onChangeText={(v) => setLastFour(v.replace(/\D/g, '').slice(0, 4))}
            keyboardType="number-pad"
          />
          <Text style={[styles.sectionLabel, { color: theme.colors.muted }]}>Color</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.colorRow}>
            {CARD_COLORS.map((c) => (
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
            <CategoryChip label={name.trim() || 'Preview'} color={color} icon="credit-card" compact selected />
          </View>
          <ToonButton
            label={editingId ? 'Save changes' : 'Add card'}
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
              {methods.find((m) => m.id === editingId)?.is_active ? (
                <ToonButton
                  label="Archive card"
                  onPress={() => {
                    const method = methods.find((m) => m.id === editingId);
                    if (method) handleArchive(method);
                  }}
                  color={theme.colors.expense}
                  style={styles.archiveBtn}
                />
              ) : null}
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
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1.5,
    paddingRight: 8,
    gap: 8,
  },
  cardTap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  archivedTitle: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: 4,
  },
  restoreBtn: {
    borderWidth: 1.5,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginRight: 6,
  },
  restoreText: { fontSize: 12, fontWeight: '800' },
  colorDot: { width: 12, height: 12, borderRadius: 6 },
  cardInfo: { flex: 1, gap: 2 },
  cardName: { fontSize: 15, fontWeight: '800' },
  cardMeta: { fontSize: 12, fontWeight: '600' },
  chevron: { fontSize: 22, fontWeight: '700' },
  empty: { fontSize: 14, fontWeight: '600', textAlign: 'center', paddingVertical: 8 },
  form: { marginTop: 8, paddingTop: 16, borderTopWidth: 1, gap: formLayout.fieldGap },
  formTitle: { fontSize: 15, fontWeight: '800' },
  sectionLabel: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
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
  archiveBtn: { marginTop: -4 },
});
