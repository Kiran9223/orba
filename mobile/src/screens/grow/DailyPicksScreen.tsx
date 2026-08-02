import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  DailyPickItem,
  DailyPicksResponse,
  getPicksHistory,
  getTodayPicks,
} from '../../api/picks';
import { getApiErrorMessage, isTimeoutError } from '../../api/errors';
import AmountText from '../../components/AmountText';
import FormattedAnalysis from '../../components/FormattedAnalysis';
import Screen from '../../components/Screen';
import ToonBadge from '../../components/ToonBadge';
import ToonCard from '../../components/ToonCard';
import { useTheme } from '../../theme';

type PicksTab = 'today' | 'history';

function formatPickDate(iso: string): string {
  const d = new Date(iso.includes('T') ? iso : `${iso}T12:00:00Z`);
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

function formatReturn(pct: number | null | undefined): string {
  if (pct == null || !Number.isFinite(pct)) {
    return '—';
  }
  const sign = pct >= 0 ? '+' : '';
  return `${sign}${pct.toFixed(1)}%`;
}

function batchAvgReturn(batch: DailyPicksResponse): number | null {
  const values = batch.picks
    .map((p) => p.return_since_pick_pct)
    .filter((r): r is number => r != null && Number.isFinite(r));
  if (values.length === 0) return null;
  return values.reduce((sum, r) => sum + r, 0) / values.length;
}

function PickCard({
  pick,
  showReturn,
  showAiInsight,
  onPress,
}: {
  pick: DailyPickItem;
  showReturn: boolean;
  showAiInsight: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const ret = pick.return_since_pick_pct;
  const retColor =
    ret == null ? theme.colors.muted : ret >= 0 ? theme.colors.income : theme.colors.expense;

  return (
    <ToonCard soft style={styles.pickCard}>
      <TouchableOpacity onPress={onPress} activeOpacity={0.85}>
        <View style={styles.pickHeader}>
          <View style={styles.pickTitleRow}>
            <ToonBadge label={`#${pick.rank}`} color={theme.colors.highlight} />
            <Text style={[styles.symbol, { color: theme.colors.text }]}>{pick.symbol}</Text>
            {pick.price_at_pick != null ? (
              <AmountText amount={pick.price_at_pick} type="neutral" fontSize={16} />
            ) : null}
          </View>
          {pick.company_name ? (
            <Text style={[styles.company, { color: theme.colors.muted }]} numberOfLines={1}>
              {pick.company_name}
            </Text>
          ) : null}
          <View style={styles.metricsRow}>
            {pick.sector ? (
              <Text style={[styles.metric, { color: theme.colors.muted }]}>{pick.sector}</Text>
            ) : null}
            {pick.pe_ratio != null ? (
              <Text style={[styles.metric, { color: theme.colors.muted }]}>
                P/E {pick.pe_ratio.toFixed(1)}
              </Text>
            ) : null}
            {pick.momentum_pct != null ? (
              <Text
                style={[
                  styles.metric,
                  {
                    color:
                      pick.momentum_pct >= 0 ? theme.colors.income : theme.colors.expense,
                  },
                ]}
              >
                1m {pick.momentum_pct >= 0 ? '+' : ''}
                {pick.momentum_pct.toFixed(1)}%
              </Text>
            ) : null}
            <Text style={[styles.metric, { color: theme.colors.muted }]}>
              Score {pick.score.toFixed(0)}
            </Text>
          </View>
          {showReturn ? (
            <Text style={[styles.returnLine, { color: retColor }]}>
              Since pick · {formatReturn(ret)}
            </Text>
          ) : null}
        </View>
      </TouchableOpacity>
      {pick.why_summary ? (
        <View style={styles.whyBlock}>
          <Text style={[styles.whyLabel, { color: theme.colors.text }]}>Why this pick</Text>
          <Text style={[styles.whyText, { color: theme.colors.muted }]}>{pick.why_summary}</Text>
        </View>
      ) : null}
      {pick.rationale ? (
        <View style={styles.whyBlock}>
          {showAiInsight ? (
            <Text style={[styles.whyLabel, { color: theme.colors.text }]}>AI insight</Text>
          ) : null}
          <FormattedAnalysis
            text={pick.rationale}
            color={theme.colors.text}
            muted={theme.colors.muted}
          />
        </View>
      ) : null}
    </ToonCard>
  );
}

function HistoryPickItem({
  pick,
  showAiInsight,
  onPress,
}: {
  pick: DailyPickItem;
  showAiInsight: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const ret = pick.return_since_pick_pct;
  const retColor =
    ret == null ? theme.colors.muted : ret >= 0 ? theme.colors.income : theme.colors.expense;

  return (
    <View style={[styles.historyPickBlock, { borderTopColor: theme.colors.borderSoft }]}>
      <TouchableOpacity onPress={onPress} activeOpacity={0.75} style={styles.compactRow}>
        <ToonBadge label={`#${pick.rank}`} color={theme.colors.highlight} small />
        <View style={styles.compactInfo}>
          <Text style={[styles.compactSymbol, { color: theme.colors.text }]}>{pick.symbol}</Text>
          {pick.company_name ? (
            <Text style={[styles.compactCompany, { color: theme.colors.muted }]} numberOfLines={1}>
              {pick.company_name}
            </Text>
          ) : null}
        </View>
        <Text style={[styles.compactReturn, { color: retColor }]}>{formatReturn(ret)}</Text>
        <Text style={[styles.compactChevron, { color: theme.colors.muted }]}>›</Text>
      </TouchableOpacity>
      {pick.why_summary ? (
        <View style={styles.historyInsightBlock}>
          <Text style={[styles.whyLabel, { color: theme.colors.text }]}>Why this pick</Text>
          <Text style={[styles.whyText, { color: theme.colors.muted }]}>{pick.why_summary}</Text>
        </View>
      ) : null}
      {pick.rationale ? (
        <View style={styles.historyInsightBlock}>
          {showAiInsight ? (
            <Text style={[styles.whyLabel, { color: theme.colors.text }]}>AI insight</Text>
          ) : null}
          <FormattedAnalysis
            text={pick.rationale}
            color={theme.colors.text}
            muted={theme.colors.muted}
          />
        </View>
      ) : null}
    </View>
  );
}

function HistoryDayRow({
  batch,
  expanded,
  onToggle,
  onOpenSymbol,
}: {
  batch: DailyPicksResponse;
  expanded: boolean;
  onToggle: () => void;
  onOpenSymbol: (symbol: string) => void;
}) {
  const theme = useTheme();
  const avg = batchAvgReturn(batch);
  const avgColor =
    avg == null ? theme.colors.muted : avg >= 0 ? theme.colors.income : theme.colors.expense;

  return (
    <ToonCard soft style={styles.historyDayCard}>
      <TouchableOpacity onPress={onToggle} activeOpacity={0.85} style={styles.historyDayHeader}>
        <View style={styles.historyDayLeft}>
          <Text style={[styles.historyDayDate, { color: theme.colors.text }]}>
            {formatPickDate(batch.pick_date)}
          </Text>
          <View style={styles.historyDayMeta}>
            <ToonBadge label="Saved" color={theme.colors.muted} small />
            {batch.ai_rationale ? (
              <ToonBadge label="AI" color={theme.colors.ai} small />
            ) : null}
            <Text style={[styles.historyDayCount, { color: theme.colors.muted }]}>
              {batch.picks.length} picks
            </Text>
          </View>
        </View>
        <View style={styles.historyDayRight}>
          <Text style={[styles.historyDayAvgLabel, { color: theme.colors.muted }]}>Avg</Text>
          <Text style={[styles.historyDayAvg, { color: avgColor }]}>{formatReturn(avg)}</Text>
          <Text style={[styles.historyDayChevron, { color: theme.colors.muted }]}>
            {expanded ? '▾' : '›'}
          </Text>
        </View>
      </TouchableOpacity>
      {expanded ? (
        <View style={styles.historyDayBody}>
          {batch.picks.map((pick) => (
            <HistoryPickItem
              key={`${batch.pick_date}-${pick.symbol}`}
              pick={pick}
              showAiInsight={batch.ai_rationale}
              onPress={() => onOpenSymbol(pick.symbol)}
            />
          ))}
        </View>
      ) : null}
    </ToonCard>
  );
}

function TodaySection({
  batch,
  onOpenSymbol,
}: {
  batch: DailyPicksResponse;
  onOpenSymbol: (symbol: string) => void;
}) {
  const theme = useTheme();

  return (
    <View style={styles.batchSection}>
      <View style={styles.batchHeader}>
        <Text style={[styles.batchDate, { color: theme.colors.text }]}>
          {formatPickDate(batch.pick_date)}
        </Text>
        <ToonBadge label="Today" color={theme.colors.primary} />
        {batch.ai_rationale ? <ToonBadge label="AI" color={theme.colors.ai} /> : null}
      </View>
      <Text style={[styles.savedHint, { color: theme.colors.muted }]}>
        Saved automatically for today
      </Text>
      {batch.picks.map((pick) => (
        <PickCard
          key={`${batch.pick_date}-${pick.symbol}`}
          pick={pick}
          showReturn={false}
          showAiInsight={batch.ai_rationale}
          onPress={() => onOpenSymbol(pick.symbol)}
        />
      ))}
    </View>
  );
}

export default function DailyPicksScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const [tab, setTab] = useState<PicksTab>('today');
  const [today, setToday] = useState<DailyPicksResponse | null>(null);
  const [history, setHistory] = useState<DailyPicksResponse[]>([]);
  const [expandedDate, setExpandedDate] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (retryToday = false) => {
    try {
      setError(null);
      let todayData: Awaited<ReturnType<typeof getTodayPicks>>;
      try {
        todayData = await getTodayPicks();
      } catch (todayErr) {
        if (isTimeoutError(todayErr) && !retryToday) {
          await new Promise((r) => setTimeout(r, 3000));
          todayData = await getTodayPicks();
        } else {
          throw todayErr;
        }
      }
      const histData = await getPicksHistory(30);
      setToday(todayData);
      const past = histData.batches.filter((b) => b.pick_date !== todayData.pick_date);
      setHistory(past);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load daily picks.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load();
    }, [load]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    void load();
  };

  const openStock = (symbol: string) => {
    (navigation as { navigate: (n: string, p: object) => void }).navigate('StockDetail', {
      symbol,
    });
  };

  const toggleDay = (pickDate: string) => {
    setExpandedDate((prev) => (prev === pickDate ? null : pickDate));
  };

  const tabAccent = theme.colors.ai;

  return (
    <Screen>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={[styles.back, { color: theme.colors.primary }]}>← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.colors.text }]}>Daily picks</Text>
        <View style={styles.backSpacer} />
      </View>

      <Text style={[styles.subtitle, { color: theme.colors.muted }]}>
        {tab === 'today'
          ? 'Top 5 from our daily screener — full detail and AI insight for today.'
          : 'Past days saved for 30 days. Tap a day to expand picks, returns, and AI insight.'}
      </Text>

      <View style={[styles.tabRow, { backgroundColor: theme.colors.surface }]}>
        {(['today', 'history'] as const).map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => setTab(t)}
            style={[
              styles.tabBtn,
              tab === t && { borderBottomWidth: 2.5, borderBottomColor: tabAccent },
            ]}
          >
            <Text
              style={[
                styles.tabLabel,
                { color: tab === t ? tabAccent : theme.colors.muted },
              ]}
            >
              {t === 'today' ? 'Today' : 'History'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading && !today && tab === 'today' ? (
        <View style={styles.center}>
          <ActivityIndicator color={theme.colors.primary} size="large" />
          <Text style={[styles.loadingHint, { color: theme.colors.muted }]}>
            Running screener and AI summaries… this can take up to a minute the first time
            today.
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {error ? (
            <Text style={[styles.error, { color: theme.colors.expense }]}>{error}</Text>
          ) : null}

          {tab === 'today' ? (
            today && today.picks.length > 0 ? (
              <TodaySection batch={today} onOpenSymbol={openStock} />
            ) : today && !loading ? (
              <Text style={[styles.empty, { color: theme.colors.muted }]}>
                No picks generated yet. Pull to refresh.
              </Text>
            ) : null
          ) : loading && history.length === 0 ? (
            <View style={styles.historyLoading}>
              <ActivityIndicator color={theme.colors.primary} />
            </View>
          ) : history.length > 0 ? (
            <View style={styles.historyList}>
              {history.map((batch) => (
                <HistoryDayRow
                  key={batch.pick_date}
                  batch={batch}
                  expanded={expandedDate === batch.pick_date}
                  onToggle={() => toggleDay(batch.pick_date)}
                  onOpenSymbol={openStock}
                />
              ))}
            </View>
          ) : (
            <Text style={[styles.historyEmpty, { color: theme.colors.muted }]}>
              No past days yet. Check back tomorrow — each day's picks are saved
              automatically.
            </Text>
          )}
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    marginBottom: 8,
  },
  back: { fontSize: 16, fontWeight: '700', minWidth: 64 },
  title: { fontSize: 20, fontWeight: '900', flex: 1, textAlign: 'center' },
  backSpacer: { minWidth: 64 },
  subtitle: {
    paddingHorizontal: 16,
    marginBottom: 10,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  tabRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
  },
  tabBtn: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  tabLabel: { fontSize: 15, fontWeight: '800' },
  scroll: { paddingHorizontal: 16, paddingBottom: 32 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingHint: { fontSize: 14, fontWeight: '600', textAlign: 'center', paddingHorizontal: 24 },
  historyLoading: { paddingVertical: 32, alignItems: 'center' },
  error: { marginBottom: 12, fontSize: 14, fontWeight: '600' },
  empty: { textAlign: 'center', fontSize: 14, fontWeight: '600', paddingVertical: 24 },
  batchSection: { gap: 10 },
  batchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  batchDate: { fontSize: 16, fontWeight: '800' },
  savedHint: { fontSize: 11, fontWeight: '600', marginBottom: 6 },
  historyList: { gap: 10 },
  historyEmpty: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
    textAlign: 'center',
    paddingVertical: 24,
  },
  historyDayCard: { padding: 0, overflow: 'hidden' },
  historyDayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  historyDayLeft: { flex: 1, gap: 6 },
  historyDayDate: { fontSize: 15, fontWeight: '800' },
  historyDayMeta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  historyDayCount: { fontSize: 11, fontWeight: '600' },
  historyDayRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  historyDayAvgLabel: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  historyDayAvg: { fontSize: 15, fontWeight: '900', minWidth: 52, textAlign: 'right' },
  historyDayChevron: { fontSize: 18, fontWeight: '700', width: 16, textAlign: 'center' },
  historyDayBody: { paddingBottom: 8 },
  historyPickBlock: { borderTopWidth: 1 },
  historyInsightBlock: {
    paddingHorizontal: 14,
    paddingBottom: 10,
    gap: 4,
  },
  compactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
  compactInfo: { flex: 1, gap: 1 },
  compactSymbol: { fontSize: 14, fontWeight: '800' },
  compactCompany: { fontSize: 11, fontWeight: '600' },
  compactReturn: { fontSize: 13, fontWeight: '800' },
  compactChevron: { fontSize: 18, fontWeight: '700' },
  pickCard: { gap: 10 },
  pickHeader: { gap: 6 },
  pickTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  symbol: { fontSize: 18, fontWeight: '900', flex: 1 },
  company: { fontSize: 13, fontWeight: '600' },
  metricsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metric: { fontSize: 11, fontWeight: '700' },
  returnLine: { fontSize: 13, fontWeight: '800', marginTop: 2 },
  whyBlock: { gap: 4, marginTop: 4 },
  whyLabel: { fontSize: 12, fontWeight: '800' },
  whyText: { fontSize: 13, fontWeight: '600', lineHeight: 19 },
});
