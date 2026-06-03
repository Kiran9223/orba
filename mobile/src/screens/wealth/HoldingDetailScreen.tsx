import {
  RouteProp,
  useFocusEffect,
  useNavigation,
  useRoute,
} from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ClosedHolding,
  HoldingTransaction,
  HoldingWithQuote,
  deleteHolding,
  getClosedHoldings,
  getHoldings,
  getTransactions,
} from '../../api/portfolio';
import { getApiErrorMessage } from '../../api/errors';
import AmountText from '../../components/AmountText';
import ToonBadge from '../../components/ToonBadge';
import ToonButton from '../../components/ToonButton';
import Screen from '../../components/Screen';
import ToonCard from '../../components/ToonCard';
import { TrackerStackParamList } from '../../navigation/TrackerNavigator';
import { holdingColor } from '../../constants/holdingColors';
import { useTheme } from '../../theme';

type Route = RouteProp<TrackerStackParamList, 'HoldingDetail'>;
type Nav = StackNavigationProp<TrackerStackParamList, 'HoldingDetail'>;

function formatClosedDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export default function HoldingDetailScreen() {
  const theme = useTheme();
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { holdingId, symbol, closed: isClosed = false } = route.params;

  const [holding, setHolding] = useState<HoldingWithQuote | null>(null);
  const [closedMeta, setClosedMeta] = useState<ClosedHolding | null>(null);
  const [transactions, setTransactions] = useState<HoldingTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const txs = await getTransactions(holdingId);
      setTransactions(txs);

      if (isClosed) {
        const closed = await getClosedHoldings();
        const match = closed.find((h) => h.id === holdingId) ?? null;
        setClosedMeta(match);
        setHolding(null);
        if (!match) {
          navigation.goBack();
        }
      } else {
        const holdings = await getHoldings();
        const match = holdings.find((h) => h.id === holdingId) ?? null;
        setHolding(match);
        setClosedMeta(null);
        if (!match) {
          navigation.goBack();
        }
      }
    } catch {
      // keep stale
    } finally {
      setLoading(false);
    }
  }, [holdingId, isClosed, navigation]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load]),
  );

  const openTrade = (side: 'buy' | 'sell') => {
    if (!holding || isClosed) return;
    navigation.navigate('TradeHolding', {
      holdingId,
      symbol,
      side,
      maxQuantity: side === 'sell' ? Number(holding.quantity) : undefined,
    });
  };

  const handleClosePosition = () => {
    Alert.alert(
      'Close position?',
      `Remove ${symbol} from your portfolio. Past buys and sells stay in trade history.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteHolding(holdingId);
              navigation.goBack();
            } catch (err: unknown) {
              Alert.alert('Error', getApiErrorMessage(err, 'Could not remove holding.'));
            }
          },
        },
      ],
    );
  };

  if (loading || (!holding && !closedMeta)) {
    return (
      <Screen style={styles.center}>
        <ActivityIndicator color={theme.colors.primary} size="large" />
      </Screen>
    );
  }

  const accent = holdingColor(symbol);

  return (
    <Screen>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={[styles.back, { color: theme.colors.primary }]}>← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.screenTitle, { color: theme.colors.text }]}>{symbol}</Text>
        <View style={styles.backSpacer} />
      </View>

      <FlatList
        data={transactions}
        keyExtractor={(t) => t.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <>
            {isClosed && closedMeta ? (
              <ToonCard soft accent={theme.colors.muted} style={styles.hero}>
                <View style={styles.closedRow}>
                  <ToonBadge label="Closed" color={theme.colors.muted} small />
                  <Text style={[styles.closedDate, { color: theme.colors.muted }]}>
                    {formatClosedDate(closedMeta.deleted_at)}
                  </Text>
                </View>
                <Text style={[styles.closedHint, { color: theme.colors.text }]}>
                  This position is no longer in your portfolio. Trade history below is
                  read-only.
                </Text>
              </ToonCard>
            ) : holding ? (
              <>
                <ToonCard accent={accent} style={styles.hero}>
                  <Text style={[styles.label, { color: theme.colors.muted }]}>
                    Market value
                  </Text>
                  <AmountText amount={holding.market_value} type="neutral" fontSize={28} />
                  <Text style={[styles.meta, { color: theme.colors.muted }]}>
                    {Number(holding.quantity)} shares · ${holding.current_price.toFixed(2)}{' '}
                    / sh
                  </Text>
                  <Text style={[styles.meta, { color: theme.colors.muted }]}>
                    Avg cost ${Number(holding.average_cost).toFixed(2)} · Cost basis $
                    {holding.cost_basis.toFixed(0)}
                  </Text>
                  <View style={styles.pnlRow}>
                    <AmountText
                      amount={holding.unrealized_pnl}
                      type={holding.unrealized_pnl >= 0 ? 'income' : 'expense'}
                      fontSize={16}
                    />
                    <Text
                      style={[
                        styles.pnlPct,
                        {
                          color:
                            holding.unrealized_pnl >= 0
                              ? theme.colors.income
                              : theme.colors.expense,
                        },
                      ]}
                    >
                      {holding.unrealized_pnl_pct >= 0 ? '+' : ''}
                      {holding.unrealized_pnl_pct.toFixed(1)}%
                    </Text>
                  </View>
                </ToonCard>

                <View style={styles.tradeRow}>
                  <ToonButton
                    label="Buy more"
                    onPress={() => openTrade('buy')}
                    style={styles.tradeBtn}
                  />
                  <ToonButton
                    label="Sell"
                    onPress={() => openTrade('sell')}
                    color={theme.colors.expense}
                    textColor="#FFFFFF"
                    style={styles.tradeBtn}
                  />
                </View>
              </>
            ) : null}

            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Trade history
            </Text>
            <Text style={[styles.sectionHint, { color: theme.colors.muted }]}>
              Every buy and sell you recorded for this stock
            </Text>
          </>
        }
        ListEmptyComponent={
          <Text style={[styles.empty, { color: theme.colors.muted }]}>No trades yet</Text>
        }
        renderItem={({ item }) => (
          <ToonCard soft style={styles.txCard}>
            <View style={styles.txTop}>
              <Text
                style={[
                  styles.txSide,
                  {
                    color: item.side === 'buy' ? theme.colors.income : theme.colors.expense,
                  },
                ]}
              >
                {item.side === 'buy' ? 'Buy' : 'Sell'}
              </Text>
              <Text style={[styles.txDate, { color: theme.colors.muted }]}>
                {item.traded_at}
              </Text>
            </View>
            <Text style={[styles.txDetail, { color: theme.colors.text }]}>
              {Number(item.quantity)} sh @ ${Number(item.price_per_share).toFixed(2)}
            </Text>
            <AmountText amount={item.total_amount} type="neutral" fontSize={14} />
            {item.note ? (
              <Text style={[styles.txNote, { color: theme.colors.muted }]}>{item.note}</Text>
            ) : null}
          </ToonCard>
        )}
        ListFooterComponent={
          !isClosed && holding ? (
            <ToonButton
              label="Close position"
              onPress={handleClosePosition}
              color={theme.colors.borderSoft}
              textColor={theme.colors.text}
              style={styles.closeBtn}
            />
          ) : null
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  back: { fontSize: 16, fontWeight: '700', minWidth: 64 },
  screenTitle: { fontSize: 20, fontWeight: '900', flex: 1, textAlign: 'center' },
  backSpacer: { minWidth: 64 },
  list: { paddingHorizontal: 16, paddingBottom: 32 },
  hero: { marginBottom: 14 },
  closedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  closedDate: { fontSize: 12, fontWeight: '600' },
  closedHint: { fontSize: 13, fontWeight: '600', lineHeight: 18 },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 4 },
  meta: { fontSize: 12, fontWeight: '600', marginTop: 6 },
  pnlRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  pnlPct: { fontSize: 14, fontWeight: '800' },
  tradeRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  tradeBtn: { flex: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginBottom: 4 },
  sectionHint: { fontSize: 12, fontWeight: '600', marginBottom: 10 },
  txCard: { marginBottom: 8 },
  txTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  txSide: { fontSize: 14, fontWeight: '900' },
  txDate: { fontSize: 12, fontWeight: '600' },
  txDetail: { fontSize: 13, fontWeight: '700', marginBottom: 4 },
  txNote: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  empty: { textAlign: 'center', marginBottom: 16 },
  closeBtn: { marginTop: 16 },
});
