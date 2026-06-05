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

function BatchSection({
  batch,
  isToday,
  onOpenSymbol,
}: {
  batch: DailyPicksResponse;
  isToday: boolean;
  onOpenSymbol: (symbol: string) => void;
}) {
  const theme = useTheme();
  const savedHint = isToday
    ? 'Saved automatically for today'
    : 'Saved snapshot · prices & picks frozen for this day';

  return (
    <View style={styles.batchSection}>
      <View style={styles.batchHeader}>
        <Text style={[styles.batchDate, { color: theme.colors.text }]}>
          {formatPickDate(batch.pick_date)}
        </Text>
        {isToday ? (
          <ToonBadge label="Today" color={theme.colors.primary} />
        ) : (
          <ToonBadge label="Saved" color={theme.colors.muted} />
        )}
        {batch.ai_rationale && isToday ? (
          <ToonBadge label="AI" color={theme.colors.ai} />
        ) : null}
      </View>
      <Text style={[styles.savedHint, { color: theme.colors.muted }]}>{savedHint}</Text>
      {batch.picks.map((pick) => (
        <PickCard
          key={`${batch.pick_date}-${pick.symbol}`}
          pick={pick}
          showReturn={!isToday}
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
  const [today, setToday] = useState<DailyPicksResponse | null>(null);
  const [history, setHistory] = useState<DailyPicksResponse[]>([]);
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

  const todayKey = today?.pick_date;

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
        Top 5 from our daily screener (P/E, momentum, volume). Each day is saved automatically
        so you can scroll back and see how picks performed.
      </Text>

      {loading && !today ? (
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

          {today && today.picks.length > 0 ? (
            <BatchSection
              batch={today}
              isToday
              onOpenSymbol={openStock}
            />
          ) : today && !loading ? (
            <Text style={[styles.empty, { color: theme.colors.muted }]}>
              No picks generated yet. Pull to refresh.
            </Text>
          ) : null}

          <View style={styles.historyBlock}>
            <Text style={[styles.historyTitle, { color: theme.colors.text }]}>
              Saved by day
            </Text>
            <Text style={[styles.historySub, { color: theme.colors.muted }]}>
              Past lists stay in Orba for 30 days with return since each pick day.
            </Text>
            {history.length > 0 ? (
              history.map((batch) => (
                <BatchSection
                  key={batch.pick_date}
                  batch={batch}
                  isToday={batch.pick_date === todayKey}
                  onOpenSymbol={openStock}
                />
              ))
            ) : (
              <Text style={[styles.historyEmpty, { color: theme.colors.muted }]}>
                No past days yet. Open Daily picks again tomorrow and earlier lists will show
                here.
              </Text>
            )}
          </View>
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
    marginBottom: 12,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  scroll: { paddingHorizontal: 16, paddingBottom: 32 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingHint: { fontSize: 14, fontWeight: '600' },
  error: { marginBottom: 12, fontSize: 14, fontWeight: '600' },
  empty: { textAlign: 'center', fontSize: 14, fontWeight: '600', paddingVertical: 24 },
  batchSection: { marginBottom: 16, gap: 10 },
  batchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  batchDate: { fontSize: 16, fontWeight: '800' },
  savedHint: { fontSize: 11, fontWeight: '600', marginBottom: 6 },
  historyBlock: { marginTop: 16, gap: 8 },
  historyTitle: { fontSize: 15, fontWeight: '800' },
  historySub: { fontSize: 12, fontWeight: '600', lineHeight: 17, marginBottom: 8 },
  historyEmpty: { fontSize: 13, fontWeight: '600', lineHeight: 18, marginBottom: 8 },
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
