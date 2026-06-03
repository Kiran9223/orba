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
import { createHolding, getQuote } from '../../api/portfolio';
import { getApiErrorMessage } from '../../api/errors';
import Screen from '../../components/Screen';
import ToonButton from '../../components/ToonButton';
import { useTheme } from '../../theme';

export default function AddHoldingModal({ navigation }: { navigation: { goBack: () => void } }) {
  const theme = useTheme();
  const [symbol, setSymbol] = useState('');
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetchingQuote, setFetchingQuote] = useState(false);

  const lookupPrice = async () => {
    const sym = symbol.trim().toUpperCase();
    if (!sym) return;
    setFetchingQuote(true);
    try {
      const q = await getQuote(sym);
      setPrice(String(q.price));
    } catch (err: unknown) {
      Alert.alert('Quote', getApiErrorMessage(err, 'Could not fetch price.'));
    } finally {
      setFetchingQuote(false);
    }
  };

  const handleSave = async () => {
    const sym = symbol.trim().toUpperCase();
    const qty = parseFloat(quantity);
    const px = parseFloat(price);
    if (!sym) {
      Alert.alert('Symbol', 'Enter a ticker symbol (e.g. AAPL).');
      return;
    }
    if (isNaN(qty) || qty <= 0 || isNaN(px) || px <= 0) {
      Alert.alert('Invalid', 'Quantity and price must be positive numbers.');
      return;
    }
    setLoading(true);
    try {
      await createHolding({
        symbol: sym,
        quantity: qty,
        price_per_share: px,
      });
      navigation.goBack();
    } catch (err: unknown) {
      Alert.alert('Error', getApiErrorMessage(err, 'Could not add holding.'));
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
          <Text style={[styles.title, { color: theme.colors.text }]}>Add holding</Text>

          <Text style={[styles.label, { color: theme.colors.muted }]}>Symbol</Text>
          <TextInput
            value={symbol}
            onChangeText={setSymbol}
            autoCapitalize="characters"
            placeholder="AAPL"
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

          <TouchableOpacity onPress={() => void lookupPrice()} disabled={fetchingQuote}>
            <Text style={[styles.link, { color: theme.colors.primary }]}>
              {fetchingQuote ? 'Fetching…' : 'Use latest price'}
            </Text>
          </TouchableOpacity>

          <Text style={[styles.label, { color: theme.colors.muted }]}>Shares</Text>
          <TextInput
            value={quantity}
            onChangeText={setQuantity}
            keyboardType="decimal-pad"
            placeholder="10"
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

          <ToonButton label="Save" onPress={() => void handleSave()} loading={loading} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  cancel: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  title: { fontSize: 24, fontWeight: '900', marginBottom: 20 },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 6, marginTop: 12 },
  input: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    fontWeight: '600',
  },
  link: { fontSize: 14, fontWeight: '700', marginTop: 8 },
});
