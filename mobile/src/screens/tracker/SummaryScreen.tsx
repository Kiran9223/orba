import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { PolarChart, Pie } from 'victory-native';
import {
  CategoryBreakdown,
  MonthlySummaryResponse,
  getMonthlySummary,
} from '../../api/tracker';
import AmountText from '../../components/AmountText';
import MonthSelector from '../../components/MonthSelector';
import { categoryEmoji } from '../../components/CategoryIcon';
import { categoryColor } from '../../constants/categoryColors';
import Screen from '../../components/Screen';
import ToonCard from '../../components/ToonCard';
import { useTheme } from '../../theme';

const now = new Date();

export default function SummaryScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [summary, setSummary] = useState<MonthlySummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setSummary(await getMonthlySummary(month, year));
    } catch {
      // keep stale
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const sorted = summary
    ? [...summary.by_category].sort((a, b) => b.total - a.total)
    : [];

  const pieData = sorted
    .filter((c) => c.total > 0)
    .map((c) => ({
      label: c.category_name,
      value: c.total,
      color: categoryColor(c.category_name, c.category_color),
    }));

  const total = summary?.total_spent ?? 0;

  return (
    <Screen>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
          <Text style={[styles.back, { color: theme.colors.primary }]}>← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.screenTitle, { color: theme.colors.text }]}>Summary</Text>
        <View style={styles.backSpacer} />
      </View>

      <MonthSelector
        month={month}
        year={year}
        onChange={(m, y) => { setMonth(m); setYear(y); }}
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={theme.colors.primary} />
        </View>
      ) : !summary || total === 0 ? (
        <View style={styles.center}>
          <Text style={{ fontSize: 40, marginBottom: 12 }}>📊</Text>
          <Text style={[styles.emptyText, { color: theme.colors.muted }]}>
            No data for this month yet
          </Text>
        </View>
      ) : (
        <FlatList
          data={sorted}
          keyExtractor={(c) => c.category_id ?? c.category_name}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <>
              {/* Income / Spent row */}
              <View style={styles.row}>
                <ToonCard accent={theme.colors.income} style={styles.halfCard}>
                  <Text style={[styles.cardLabel, { color: theme.colors.muted }]}>Income</Text>
                  <AmountText amount={summary.total_income} type="income" fontSize={20} />
                </ToonCard>
                <ToonCard accent={theme.colors.expense} style={styles.halfCard}>
                  <Text style={[styles.cardLabel, { color: theme.colors.muted }]}>Spent</Text>
                  <AmountText amount={summary.total_spent} type="expense" fontSize={20} />
                </ToonCard>
              </View>

              {/* Net cashflow */}
              <ToonCard
                accent={(summary.net ?? summary.net_cashflow) >= 0 ? theme.colors.income : theme.colors.expense}
                style={styles.netCard}
              >
                <Text style={[styles.cardLabel, { color: theme.colors.muted }]}>Net cashflow</Text>
                <AmountText
                  amount={summary.net ?? summary.net_cashflow}
                  type={(summary.net ?? summary.net_cashflow) >= 0 ? 'income' : 'expense'}
                  fontSize={28}
                />
              </ToonCard>

              {/* Donut chart */}
              {pieData.length > 0 && (
                <ToonCard soft style={styles.chartCard}>
                  <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                    Spending by category
                  </Text>
                  <View style={styles.chartWrap}>
                    <PolarChart
                      data={pieData}
                      labelKey="label"
                      valueKey="value"
                      colorKey="color"
                    >
                      <Pie.Chart innerRadius="50%">
                        {({ slice }) => <Pie.Slice />}
                      </Pie.Chart>
                    </PolarChart>
                  </View>
                </ToonCard>
              )}

              <Text style={[styles.sectionTitle, styles.legendHeader, { color: theme.colors.text }]}>
                Breakdown
              </Text>
            </>
          }
          renderItem={({ item }: { item: CategoryBreakdown }) => {
            const pct = total > 0 ? (item.total / total) * 100 : 0;
            return (
              <View style={[styles.legendRow, { borderBottomColor: theme.colors.borderSoft }]}>
                <Text style={styles.catEmoji}>{categoryEmoji(item.category_icon)}</Text>
                <Text style={[styles.catName, { color: theme.colors.text }]} numberOfLines={1}>
                  {item.category_name}
                </Text>
                <Text style={[styles.pct, { color: theme.colors.muted }]}>
                  {pct.toFixed(1)}%
                </Text>
                <AmountText amount={item.total} type="expense" fontSize={14} />
              </View>
            );
          }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 4,
  },
  back: {
    fontSize: 15,
    fontWeight: '800',
    minWidth: 64,
  },
  screenTitle: {
    fontSize: 17,
    fontWeight: '900',
  },
  backSpacer: {
    minWidth: 64,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: { paddingHorizontal: 16, paddingBottom: 32 },
  row: { flexDirection: 'row', gap: 12, marginVertical: 12 },
  halfCard: { flex: 1 },
  cardLabel: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
  netCard: { marginBottom: 16 },
  chartCard: { marginBottom: 16 },
  chartWrap: { height: 220, marginTop: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  legendHeader: { marginBottom: 8 },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  catEmoji: { fontSize: 20, width: 28, textAlign: 'center' },
  catName: { flex: 1, fontSize: 14, fontWeight: '700' },
  pct: { fontSize: 13, fontWeight: '600', minWidth: 42, textAlign: 'right' },
  emptyText: { fontSize: 15, fontWeight: '600' },
});
