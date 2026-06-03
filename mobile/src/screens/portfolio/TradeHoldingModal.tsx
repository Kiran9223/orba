import { RouteProp, useRoute } from '@react-navigation/native';
import React, { useState } from 'react';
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
import { addTransaction, getQuote } from '../../api/portfolio';
import { getApiErrorMessage } from '../../api/errors';
import { TrackerStackParamList } from '../../navigation/TrackerNavigator';
import Screen from '../../components/Screen';
import ToonButton from '../../components/ToonButton';
import { useTheme } from '../../theme';

type Route = RouteProp<TrackerStackParamList, 'TradeHolding'>;

export default function TradeHoldingModal({
  navigation,
}: {
  navigation: { goBack: () => void };
}) {
  const theme = useTheme();
  const route = useRoute<Route>();
  const { holdingId, symbol, side: initialSide, maxQuantity } = route.params;

  const [side, setSide] = useState<'buy' | 'sell'>(initialSide);
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetchingQuote, setFetchingQuote] = useState(false);

  const lookupPrice = async () => {
    setFetchingQuote(true);
    try {
      const q = await getQuote(symbol);
      setPrice(String(q.price));
    } catch (err: unknown) {
      Alert.alert('Quote', getApiErrorMessage(err, 'Could not fetch price.'));
    } finally {
      setFetchingQuote(false);
    }
  };

  const fillMaxSell = () => {
    if (maxQuantity != null && maxQuantity > 0) {
      setQuantity(String(maxQuantity));
    }
  };

  const handleSave = async () => {
    const qty = parseFloat(quantity);
    const px = parseFloat(price);
    if (isNaN(qty) || qty <= 0 || isNaN(px) || px <= 0) {
      Alert.alert('Invalid', 'Shares and price must be positive numbers.');
      return;
    }
    if (side === 'sell' && maxQuantity != null && qty > maxQuantity) {
      Alert.alert('Too many shares', `You only hold ${maxQuantity} shares.`);
      return;
    }
    setLoading(true);
    try {
      await addTransaction(holdingId, {
        side,
        quantity: qty,
        price_per_share: px,
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      navigation.goBack();
    } catch (err: unknown) {
      Alert.alert('Error', getApiErrorMessage(err, 'Could not save trade.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={[styles.cancel, { color: theme.colors.primary }]}>Cancel</Text>
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.colors.text }]}>
            {side === 'buy' ? 'Buy' : 'Sell'} {symbol}
          </Text>

          <View style={styles.sideRow}>
            {(['buy', 'sell'] as const).map((s) => (
              <TouchableOpacity
                key={s}
                onPress={() => setSide(s)}
                style={[
                  styles.sideChip,
                  {
                    backgroundColor: side === s ? theme.colors.primary : theme.colors.card,
                    borderColor: side === s ? theme.colors.outline : theme.colors.borderSoft,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.sideText,
                    {
                      color:
                        side === s
                          ? theme.mode === 'dark'
                            ? '#0E0F1A'
                            : '#FFFFFF'
                          : theme.colors.text,
                    },
                  ]}
                >
                  {s === 'buy' ? 'Buy' : 'Sell'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity onPress={() => void lookupPrice()} disabled={fetchingQuote}>
            <Text style={[styles.link, { color: theme.colors.primary }]}>
              {fetchingQuote ? 'Fetching…' : 'Use latest price'}
            </Text>
          </TouchableOpacity>

          <Text style={[styles.label, { color: theme.colors.muted }]}>Shares</Text>
          <View style={styles.qtyRow}>
            <TextInput
              value={quantity}
              onChangeText={setQuantity}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={theme.colors.muted}
              style={[
                styles.input,
                styles.qtyInput,
                {
                  color: theme.colors.text,
                  borderColor: theme.colors.borderSoft,
                  backgroundColor: theme.colors.card,
                },
              ]}
            />
            {side === 'sell' && maxQuantity != null ? (
              <TouchableOpacity onPress={fillMaxSell}>
                <Text style={[styles.maxBtn, { color: theme.colors.primary }]}>
                  Max ({maxQuantity})
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <Text style={[styles.label, { color: theme.colors.muted }]}>Price per share</Text>
          <TextInput
            value={price}
            onChangeText={setPrice}
            keyboardType="decimal-pad"
            placeholder="0.00"
            placeholderTextColor={theme.colors.muted}
            style={[
              styles.input,
              {
                color: theme.colors.text,
                borderColor: theme.colors.borderSoft,
                backgroundColor: theme.colors.card,
              },
            ]}
          />

          <Text style={[styles.label, { color: theme.colors.muted }]}>Note (optional)</Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="DCA, rebalance…"
            placeholderTextColor={theme.colors.muted}
            style={[
              styles.input,
              {
                color: theme.colors.text,
                borderColor: theme.colors.borderSoft,
                backgroundColor: theme.colors.card,
              },
            ]}
          />

          <ToonButton
            label={side === 'buy' ? 'Confirm buy' : 'Confirm sell'}
            onPress={() => void handleSave()}
            loading={loading}
            color={side === 'buy' ? theme.colors.primary : theme.colors.expense}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  cancel: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  title: { fontSize: 24, fontWeight: '900', marginBottom: 16 },
  sideRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  sideChip: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
  },
  sideText: { fontSize: 15, fontWeight: '800' },
  link: { fontSize: 14, fontWeight: '700', marginBottom: 8 },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 6, marginTop: 12 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  qtyInput: { flex: 1 },
  input: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    fontWeight: '600',
  },
  maxBtn: { fontSize: 13, fontWeight: '800' },
});
