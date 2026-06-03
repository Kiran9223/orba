import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ClosedHolding,
  HoldingWithQuote,
  NetWorth,
  PortfolioSummary,
  getClosedHoldings,
  PortfolioPerformance,
  getHoldings,
  getNetWorth,
  getPortfolioPerformance,
  getPortfolioSummary,
} from '../../api/portfolio';
import AllocationChart from '../../components/AllocationChart';
import PortfolioPerformanceChart from '../../components/PortfolioPerformanceChart';
import AmountText from '../../components/AmountText';
import ToonBadge from '../../components/ToonBadge';
import ToonButton from '../../components/ToonButton';
import Screen from '../../components/Screen';
import ToonCard from '../../components/ToonCard';
import { useTheme } from '../../theme';

export default function WealthScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const [holdings, setHoldings] = useState<HoldingWithQuote[]>([]);
  const [netWorth, setNetWorth] = useState<NetWorth | null>(null);
  const [summary, setSummary] = useState<PortfolioSummary | null>(null);
  const [closed, setClosed] = useState<ClosedHolding[]>([]);
  const [performance, setPerformance] = useState<PortfolioPerformance | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [h, nw, s, c, perf] = await Promise.all([
        getHoldings(),
        getNetWorth(),
        getPortfolioSummary().catch(() => null),
        getClosedHoldings().catch(() => []),
        getPortfolioPerformance(6).catch(() => null),
      ]);
      setHoldings(h);
      setNetWorth(nw);
      setSummary(s);
      setClosed(c);
      setPerformance(perf);
    } catch {
      // keep stale
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    void load();
  };

  const openAddHolding = () => {
    navigation.getParent()?.navigate('AddHoldingModal');
  };

  const openHolding = (item: HoldingWithQuote) => {
    navigation.getParent()?.navigate('HoldingDetail', {
      holdingId: item.id,
      symbol: item.symbol,
    });
  };

  const openClosedHolding = (item: ClosedHolding) => {
    navigation.getParent()?.navigate('HoldingDetail', {
      holdingId: item.id,
      symbol: item.symbol,
      closed: true,
    });
  };

  const formatClosedDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return '';
    }
  };

  const isDelayed =
    netWorth?.is_delayed ?? summary?.is_delayed ?? holdings[0]?.is_delayed;

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Wealth</Text>
        {isDelayed ? (
          <ToonBadge label="Delayed" color={theme.colors.warning} small />
        ) : null}
      </View>
      <Text style={[styles.subtitle, { color: theme.colors.muted }]}>
        Holdings, allocation & P&L
      </Text>

      {loading && !refreshing ? (
        <ActivityIndicator color={theme.colors.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={holdings}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListHeaderComponent={
            <>
              {netWorth ? (
                <ToonCard accent={theme.colors.ai} style={styles.card}>
                  <Text style={[styles.cardLabel, { color: theme.colors.muted }]}>
                    Net worth
                  </Text>
                  <AmountText amount={netWorth.net_worth} type="neutral" fontSize={32} />
                  <View style={styles.row}>
                    <View>
                      <Text style={[styles.metaLabel, { color: theme.colors.muted }]}>
                        Invested
                      </Text>
                      <AmountText
                        amount={netWorth.portfolio_value}
                        type="neutral"
                        fontSize={14}
                      />
                    </View>
                    <View>
                      <Text style={[styles.metaLabel, { color: theme.colors.muted }]}>
                        Cash (est.)
                      </Text>
                      <AmountText
                        amount={netWorth.cash_estimate}
                        type="neutral"
                        fontSize={14}
                      />
                    </View>
                  </View>
                  {summary && summary.holdings_count > 0 ? (
                    <View style={styles.summaryPnl}>
                      <Text style={[styles.metaLabel, { color: theme.colors.muted }]}>
                        Unrealized P&L
                      </Text>
                      <AmountText
                        amount={summary.total_unrealized_pnl}
                        type={
                          summary.total_unrealized_pnl >= 0 ? 'income' : 'expense'
                        }
                        fontSize={16}
                      />
                      <Text
                        style={[
                          styles.pnlPct,
                          {
                            color:
                              summary.total_unrealized_pnl >= 0
                                ? theme.colors.income
                                : theme.colors.expense,
                          },
                        ]}
                      >
                        {summary.total_unrealized_pnl_pct >= 0 ? '+' : ''}
                        {summary.total_unrealized_pnl_pct.toFixed(1)}%
                      </Text>
                    </View>
                  ) : null}
                </ToonCard>
              ) : null}

              {summary && summary.allocation.length > 0 ? (
                <AllocationChart allocation={summary.allocation} theme={theme} />
              ) : null}

              {performance && performance.entries.length > 0 ? (
                <ToonCard soft style={styles.perfCard}>
                  <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                    Performance
                  </Text>
                  <Text style={[styles.perfSub, { color: theme.colors.muted }]}>
                    Last {performance.months} months · month-end estimates
                  </Text>
                  <PortfolioPerformanceChart
                    entries={performance.entries}
                    theme={theme}
                  />
                </ToonCard>
              ) : null}

              <ToonButton label="Add holding" onPress={openAddHolding} style={styles.addBtn} />

              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Holdings
              </Text>
            </>
          }
          ListEmptyComponent={
            <Text style={[styles.empty, { color: theme.colors.muted }]}>
              No holdings yet. Add your first position above.
            </Text>
          }
          renderItem={({ item }) => {
            const pnlType =
              item.unrealized_pnl >= 0 ? 'income' : ('expense' as const);
            return (
              <TouchableOpacity activeOpacity={0.85} onPress={() => openHolding(item)}>
                <ToonCard soft style={styles.holdingCard}>
                  <View style={styles.holdingTop}>
                    <Text style={[styles.symbol, { color: theme.colors.text }]}>
                      {item.symbol}
                    </Text>
                    <AmountText amount={item.market_value} type="neutral" fontSize={18} />
                    <Text style={[styles.chevron, { color: theme.colors.muted }]}>›</Text>
                  </View>
                  <Text style={[styles.shares, { color: theme.colors.muted }]}>
                    {Number(item.quantity)} sh · avg ${Number(item.average_cost).toFixed(2)}
                  </Text>
                  <View style={styles.holdingBottom}>
                    <Text style={[styles.price, { color: theme.colors.muted }]}>
                      ${item.current_price.toFixed(2)}
                    </Text>
                    <AmountText
                      amount={item.unrealized_pnl}
                      type={pnlType}
                      fontSize={14}
                    />
                    <Text
                      style={[
                        styles.pnlPct,
                        {
                          color:
                            item.unrealized_pnl >= 0
                              ? theme.colors.income
                              : theme.colors.expense,
                        },
                      ]}
                    >
                      {item.unrealized_pnl_pct >= 0 ? '+' : ''}
                      {item.unrealized_pnl_pct.toFixed(1)}%
                    </Text>
                  </View>
                </ToonCard>
              </TouchableOpacity>
            );
          }}
          contentContainerStyle={styles.list}
          ListFooterComponent={
            closed.length > 0 ? (
              <View style={styles.closedSection}>
                <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                  Closed positions
                </Text>
                <Text style={[styles.closedHint, { color: theme.colors.muted }]}>
                  Past stocks you removed — tap for trade history
                </Text>
                {closed.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    activeOpacity={0.85}
                    onPress={() => openClosedHolding(item)}
                  >
                    <ToonCard soft style={styles.closedCard}>
                      <View style={styles.holdingTop}>
                        <Text style={[styles.symbol, { color: theme.colors.muted }]}>
                          {item.symbol}
                        </Text>
                        <Text style={[styles.chevron, { color: theme.colors.muted }]}>›</Text>
                      </View>
                      <Text style={[styles.closedDate, { color: theme.colors.muted }]}>
                        Closed {formatClosedDate(item.deleted_at)}
                      </Text>
                    </ToonCard>
                  </TouchableOpacity>
                ))}
              </View>
            ) : null
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  title: { fontSize: 26, fontWeight: '900' },
  subtitle: {
    fontSize: 13,
    fontWeight: '600',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  loader: { marginTop: 40 },
  list: { paddingHorizontal: 16, paddingBottom: 32 },
  card: { marginBottom: 16 },
  cardLabel: { fontSize: 12, fontWeight: '700', marginBottom: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
  metaLabel: { fontSize: 11, fontWeight: '600', marginBottom: 2 },
  summaryPnl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    flexWrap: 'wrap',
  },
  addBtn: { marginBottom: 16 },
  perfCard: { marginBottom: 16, gap: 8 },
  perfSub: { fontSize: 11, fontWeight: '600', marginBottom: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginBottom: 10 },
  holdingCard: { marginBottom: 10 },
  holdingTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  symbol: { fontSize: 18, fontWeight: '900', flex: 1 },
  chevron: { fontSize: 20, fontWeight: '700' },
  shares: { fontSize: 12, marginTop: 4 },
  holdingBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  price: { fontSize: 12, flex: 1 },
  pnlPct: { fontSize: 12, fontWeight: '800' },
  empty: { textAlign: 'center', marginTop: 24, fontSize: 14 },
  closedSection: { marginTop: 8, paddingBottom: 16 },
  closedHint: { fontSize: 12, fontWeight: '600', marginBottom: 10 },
  closedCard: { marginBottom: 8, opacity: 0.92 },
  closedDate: { fontSize: 12, marginTop: 4 },
});
