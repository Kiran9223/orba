import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ChartRange,
  DeepAnalysis,
  Fundamentals,
  SentimentResponse,
  addToWatchlist,
  getChart,
  getDeepAnalysis,
  getFundamentals,
  getQuote,
  getSentiment,
  getWatchlist,
} from '../../api/analyzer';
import { getApiErrorMessage } from '../../api/errors';
import AmountText from '../../components/AmountText';
import FormattedAnalysis from '../../components/FormattedAnalysis';
import PriceLineChart from '../../components/PriceLineChart';
import ToonBadge from '../../components/ToonBadge';
import ToonButton from '../../components/ToonButton';
import Screen from '../../components/Screen';
import ToonCard from '../../components/ToonCard';
import { TrackerStackParamList } from '../../navigation/TrackerNavigator';
import { useTheme } from '../../theme';

type Route = RouteProp<TrackerStackParamList, 'StockDetail'>;
const RANGES: ChartRange[] = ['1d', '1w', '1m', '1y'];

function formatMarketValue(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) {
    return '—';
  }
  if (value >= 1e12) {
    return `$${(value / 1e12).toFixed(2)}T`;
  }
  if (value >= 1e9) {
    return `$${(value / 1e9).toFixed(2)}B`;
  }
  if (value >= 1e6) {
    return `$${(value / 1e6).toFixed(2)}M`;
  }
  return `$${value.toFixed(0)}`;
}

export default function StockDetailScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const route = useRoute<Route>();
  const { symbol } = route.params;

  const [range, setRange] = useState<ChartRange>('1m');
  const [price, setPrice] = useState<number | null>(null);
  const [fundamentals, setFundamentals] = useState<Fundamentals | null>(null);
  const [sentiment, setSentiment] = useState<SentimentResponse | null>(null);
  const [analysis, setAnalysis] = useState<DeepAnalysis | null>(null);
  const [chartBars, setChartBars] = useState<{ timestamp: string; close: number }[]>([]);
  const [onWatchlist, setOnWatchlist] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingChart, setLoadingChart] = useState(false);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);

  const loadCore = useCallback(async () => {
    setLoading(true);
    try {
      const [q, f, s, wl] = await Promise.all([
        getQuote(symbol),
        getFundamentals(symbol),
        getSentiment(symbol),
        getWatchlist(),
      ]);
      setPrice(q.price);
      setFundamentals(f);
      setSentiment(s);
      setOnWatchlist(wl.some((w) => w.symbol === symbol.toUpperCase()));
    } catch {
      // partial ok
    } finally {
      setLoading(false);
    }
  }, [symbol]);

  const loadChart = useCallback(async () => {
    setLoadingChart(true);
    try {
      const c = await getChart(symbol, range);
      setChartBars(c.bars);
    } catch {
      setChartBars([]);
    } finally {
      setLoadingChart(false);
    }
  }, [symbol, range]);

  useEffect(() => {
    void loadCore();
  }, [loadCore]);

  useEffect(() => {
    void loadChart();
  }, [loadChart]);

  const toggleWatchlist = async () => {
    if (onWatchlist) {
      Alert.alert('On watchlist', 'Remove it from the analyzer watchlist screen.');
      return;
    }
    try {
      await addToWatchlist(symbol, fundamentals?.company_name ?? undefined);
      setOnWatchlist(true);
    } catch (err: unknown) {
      Alert.alert('Error', getApiErrorMessage(err, 'Could not add to watchlist.'));
    }
  };

  const runAnalysis = async () => {
    setLoadingAnalysis(true);
    try {
      setAnalysis(await getDeepAnalysis(symbol));
    } catch (err: unknown) {
      Alert.alert('Analysis', getApiErrorMessage(err, 'Deep analysis unavailable.'));
    } finally {
      setLoadingAnalysis(false);
    }
  };

  const sentimentColor =
    sentiment?.overall_label === 'positive'
      ? theme.colors.income
      : sentiment?.overall_label === 'negative'
        ? theme.colors.expense
        : theme.colors.muted;

  if (loading) {
    return (
      <Screen style={styles.center}>
        <ActivityIndicator color={theme.colors.primary} size="large" />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={[styles.back, { color: theme.colors.primary }]}>← Back</Text>
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.colors.text }]}>{symbol}</Text>
          <TouchableOpacity
            onPress={() => void toggleWatchlist()}
            accessibilityLabel={onWatchlist ? 'On watchlist' : 'Add to watchlist'}
            style={[
              styles.watchBtn,
              {
                borderColor: theme.colors.primary,
                backgroundColor: onWatchlist ? theme.colors.primary : theme.colors.card,
              },
            ]}
          >
            <Text
              style={[
                styles.watchBtnIcon,
                {
                  color: onWatchlist ? theme.colors.onPrimary : theme.colors.primary,
                },
              ]}
            >
              {onWatchlist ? '★' : '☆'}
            </Text>
          </TouchableOpacity>
        </View>

        {fundamentals?.company_name ? (
          <Text style={[styles.sub, { color: theme.colors.muted }]}>
            {fundamentals.company_name}
          </Text>
        ) : null}

        <ToonCard accent={theme.colors.ai} style={styles.card}>
          {price != null ? (
            <AmountText amount={price} type="neutral" fontSize={32} />
          ) : (
            <Text style={{ color: theme.colors.muted }}>Price unavailable</Text>
          )}
          <ToonBadge label="Delayed" color={theme.colors.warning} small />
        </ToonCard>

        <View style={styles.rangeRow}>
          {RANGES.map((r) => (
            <TouchableOpacity
              key={r}
              onPress={() => setRange(r)}
              style={[
                styles.rangeChip,
                {
                  backgroundColor: range === r ? theme.colors.primary : theme.colors.card,
                  borderColor: range === r ? theme.colors.outline : theme.colors.borderSoft,
                },
              ]}
            >
              <Text
                style={[
                  styles.rangeText,
                  {
                    color:
                      range === r
                        ? theme.mode === 'dark'
                          ? '#0E0F1A'
                          : '#FFF'
                        : theme.colors.text,
                  },
                ]}
              >
                {r.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <ToonCard soft style={styles.chartCard}>
          {loadingChart ? (
            <ActivityIndicator color={theme.colors.primary} />
          ) : (
            <PriceLineChart bars={chartBars} theme={theme} />
          )}
        </ToonCard>

        {fundamentals ? (
          <ToonCard soft style={styles.card}>
            <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Fundamentals</Text>
            {fundamentals.quote_type ? (
              <Text style={[styles.fact, { color: theme.colors.muted }]}>
                Type · {fundamentals.quote_type}
              </Text>
            ) : null}
            <Text style={[styles.fact, { color: theme.colors.muted }]}>
              {fundamentals.quote_type === 'ETF' || fundamentals.quote_type === 'MUTUALFUND'
                ? 'Category'
                : 'Sector'}{' '}
              · {fundamentals.sector ?? '—'}
            </Text>
            {fundamentals.quote_type !== 'ETF' && fundamentals.quote_type !== 'MUTUALFUND' ? (
              <Text style={[styles.fact, { color: theme.colors.muted }]}>
                P/E · {fundamentals.pe_ratio?.toFixed(2) ?? '—'} · EPS ·{' '}
                {fundamentals.eps?.toFixed(2) ?? '—'}
              </Text>
            ) : null}
            <Text style={[styles.fact, { color: theme.colors.muted }]}>
              {fundamentals.quote_type === 'ETF' || fundamentals.quote_type === 'MUTUALFUND'
                ? 'AUM'
                : 'Mkt cap'}{' '}
              · {formatMarketValue(fundamentals.market_cap)}
            </Text>
            <Text style={[styles.fact, { color: theme.colors.muted }]}>
              52w · {fundamentals.fifty_two_week_low?.toFixed(2) ?? '—'} –{' '}
              {fundamentals.fifty_two_week_high?.toFixed(2) ?? '—'}
            </Text>
          </ToonCard>
        ) : null}

        {sentiment ? (
          <ToonCard soft style={styles.card}>
            <View style={styles.sentRow}>
              <Text style={[styles.cardTitle, { color: theme.colors.text }]}>News sentiment</Text>
              <Text style={[styles.sentLabel, { color: sentimentColor }]}>
                {sentiment.overall_label}
              </Text>
            </View>
            {sentiment.headlines.length === 0 ? (
              <Text style={[styles.fact, { color: theme.colors.muted }]}>No recent headlines</Text>
            ) : (
              sentiment.headlines.slice(0, 6).map((h, i) => {
                const labelColor =
                  h.label === 'positive'
                    ? theme.colors.income
                    : h.label === 'negative'
                      ? theme.colors.expense
                      : theme.colors.muted;
                return (
                  <View key={`${i}-${h.title.slice(0, 12)}`} style={styles.headlineRow}>
                    <Text style={[styles.headlineTag, { color: labelColor }]}>
                      {h.label}
                    </Text>
                    <Text
                      style={[styles.headline, { color: theme.colors.text }]}
                      numberOfLines={2}
                    >
                      {h.title}
                    </Text>
                  </View>
                );
              })
            )}
          </ToonCard>
        ) : null}

        <ToonButton
          label={loadingAnalysis ? 'Analyzing…' : 'Deep analysis (AI)'}
          onPress={() => void runAnalysis()}
          loading={loadingAnalysis}
          color={theme.colors.ai}
          style={styles.analyzeBtn}
        />

        {analysis ? (
          <ToonCard soft accent={theme.colors.ai} style={styles.card}>
            <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
              AI insight {analysis.cached ? '(cached)' : ''}
            </Text>
            <FormattedAnalysis
              text={analysis.analysis}
              color={theme.colors.text}
              muted={theme.colors.muted}
            />
          </ToonCard>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { paddingBottom: 32 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 8,
  },
  back: { fontSize: 16, fontWeight: '700' },
  watchBtn: {
    minWidth: 44,
    height: 40,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  watchBtnIcon: { fontSize: 20, fontWeight: '900' },
  title: { flex: 1, fontSize: 22, fontWeight: '900', textAlign: 'center' },
  sub: { paddingHorizontal: 16, marginBottom: 8, fontSize: 14, fontWeight: '600' },
  card: { marginHorizontal: 16, marginBottom: 12, gap: 8 },
  chartCard: { marginHorizontal: 16, marginBottom: 12, gap: 8, overflow: 'hidden' },
  rangeRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, marginBottom: 12 },
  rangeChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  rangeText: { fontSize: 12, fontWeight: '800' },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  fact: { fontSize: 13, fontWeight: '600' },
  sentRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sentLabel: { fontSize: 14, fontWeight: '900', textTransform: 'capitalize' },
  headlineRow: { marginBottom: 8, gap: 2 },
  headlineTag: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  headline: { fontSize: 12, fontWeight: '600', lineHeight: 17 },
  analyzeBtn: { marginHorizontal: 16, marginBottom: 12 },
});
