import { useFocusEffect } from '@react-navigation/native';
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
  BudgetStatusResponse,
  CashflowEntryResponse,
  MonthlySummaryResponse,
  getBudgetStatus,
  getCashflowTrend,
  getMonthlySummary,
} from '../../api/tracker';
import AmountText from '../../components/AmountText';
import CashflowTrendChart from '../../components/CashflowTrendChart';
import CategoryIcon from '../../components/CategoryIcon';
import MonthSelector from '../../components/MonthSelector';
import Screen from '../../components/Screen';
import ToonCard from '../../components/ToonCard';
import { openSummary } from '../../navigation/openSummary';
import { useAuth } from '../../store/authStore';
import { categoryColor } from '../../constants/categoryColors';
import { useTheme } from '../../theme';

interface Props {
  navigation: any;
}

const now = new Date();

export default function DashboardScreen({ navigation }: Props) {
  const theme = useTheme();
  const { email } = useAuth();
  const displayName = email?.split('@')[0] ?? 'there';
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [summary, setSummary] = useState<MonthlySummaryResponse | null>(null);
  const [budgets, setBudgets] = useState<BudgetStatusResponse[]>([]);
  const [cashflow, setCashflow] = useState<CashflowEntryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    try {
      const [s, b] = await Promise.all([
        getMonthlySummary(month, year),
        getBudgetStatus(month, year),
      ]);
      setSummary(s);
      setBudgets(b);
      try {
        setCashflow(await getCashflowTrend(6, month, year));
      } catch {
        setCashflow([]);
      }
    } catch {
      // silently fail — user sees stale data
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [month, year]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onRefresh = () => { setRefreshing(true); load(true); };

  const budgetBarColor = (pct: number) => {
    if (pct >= 100) return theme.colors.expense;
    if (pct >= 70) return theme.colors.warning;
    return theme.colors.primary;
  };

  if (loading) {
    return (
      <Screen style={styles.center}>
        <ActivityIndicator color={theme.colors.primary} size="large" />
      </Screen>
    );
  }

  return (
    <Screen>
      <MonthSelector
        month={month}
        year={year}
        onChange={(m, y) => {
          setMonth(m);
          setYear(y);
        }}
      />
      <FlatList
        data={budgets}
        keyExtractor={(b) => b.id}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
          />
        }
        ListHeaderComponent={
          <>
            {/* Header */}
            <View style={styles.headerRow}>
              <Text style={[styles.greeting, { color: theme.colors.text }]}>
                Hey {displayName} 👋
              </Text>
              <Text style={[styles.period, { color: theme.colors.muted }]}>
                {new Date(year, month - 1).toLocaleString('default', {
                  month: 'long',
                  year: 'numeric',
                })}
              </Text>
            </View>

            {/* Summary cards row */}
            <View style={styles.cardsRow}>
              <ToonCard accent={theme.colors.primary} style={styles.halfCard}>
                <Text style={[styles.cardLabel, { color: theme.colors.muted }]}>
                  Net cashflow
                </Text>
                <AmountText
                  amount={summary?.net ?? summary?.net_cashflow ?? 0}
                  type={
                    (summary?.net ?? summary?.net_cashflow ?? 0) >= 0 ? 'income' : 'expense'
                  }
                  fontSize={22}
                />
              </ToonCard>
              <ToonCard accent={theme.colors.expense} style={styles.halfCard}>
                <Text style={[styles.cardLabel, { color: theme.colors.muted }]}>
                  Spent
                </Text>
                <AmountText
                  amount={summary?.total_spent ?? 0}
                  type="expense"
                  fontSize={22}
                />
              </ToonCard>
            </View>

            {/* vs last month */}
            {summary && (
              <Text style={[styles.vsText, { color: theme.colors.muted }]}>
                {summary.vs_last_month_pct >= 0 ? '+' : ''}
                {summary.vs_last_month_pct.toFixed(1)}% vs last month
              </Text>
            )}

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => openSummary(navigation)}
            >
              <ToonCard soft accent={theme.colors.ai} style={styles.summaryLink}>
                <View style={styles.summaryLinkRow}>
                  <Text style={[styles.summaryLinkTitle, { color: theme.colors.text }]}>
                    Monthly summary
                  </Text>
                  <Text style={[styles.summaryLinkChevron, { color: theme.colors.muted }]}>
                    ›
                  </Text>
                </View>
                <Text style={[styles.summaryLinkSub, { color: theme.colors.muted }]}>
                  Category breakdown & donut chart
                </Text>
              </ToonCard>
            </TouchableOpacity>

            <ToonCard soft style={styles.chartCard}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Cashflow trend
              </Text>
              <Text style={[styles.chartSubtitle, { color: theme.colors.muted }]}>
                Last 6 months ending {new Date(year, month - 1).toLocaleString('default', { month: 'short', year: 'numeric' })}
              </Text>
              <CashflowTrendChart entries={cashflow} theme={theme} />
            </ToonCard>

            {/* Budget section header */}
            <Text style={[styles.sectionTitle, styles.sectionPad, { color: theme.colors.text }]}>
              Budgets
            </Text>
          </>
        }
        renderItem={({ item }) => (
          <ToonCard soft style={styles.budgetRow}>
            <View style={styles.budgetInfo}>
              <CategoryIcon
                icon={item.category_icon}
                color={categoryColor(item.category_name, item.category_color)}
                size={36}
              />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={[styles.budgetName, { color: theme.colors.text }]}>
                  {item.category_name}
                </Text>
                <View style={[styles.progressTrack, { backgroundColor: theme.colors.borderSoft }]}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        backgroundColor: budgetBarColor(item.percentage_used),
                        width: `${Math.min(item.percentage_used, 100)}%`,
                      },
                    ]}
                  />
                </View>
              </View>
              <Text style={[styles.budgetPct, { color: budgetBarColor(item.percentage_used) }]}>
                {item.percentage_used.toFixed(0)}%
              </Text>
            </View>
          </ToonCard>
        )}
        ListEmptyComponent={
          budgets.length === 0 && !loading ? (
            <Text style={[styles.empty, { color: theme.colors.muted }]}>
              No budgets set yet
            </Text>
          ) : null
        }
        contentContainerStyle={styles.listContent}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: { paddingHorizontal: 16, paddingBottom: 32 },
  summaryLink: { marginBottom: 16 },
  summaryLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryLinkTitle: { fontSize: 15, fontWeight: '800' },
  summaryLinkChevron: { fontSize: 22, fontWeight: '700' },
  summaryLinkSub: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  headerRow: {
    paddingTop: 8,
    paddingBottom: 8,
  },
  greeting: { fontSize: 22, fontWeight: '900' },
  period: { fontSize: 13, fontWeight: '600', marginTop: 2 },
  cardsRow: { flexDirection: 'row', gap: 12, marginVertical: 12 },
  halfCard: { flex: 1 },
  cardLabel: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
  vsText: { fontSize: 12, fontWeight: '600', marginBottom: 12, textAlign: 'center' },
  chartCard: { marginBottom: 20, gap: 8 },
  chartSubtitle: { fontSize: 11, fontWeight: '600', marginBottom: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  sectionPad: { marginBottom: 10 },
  budgetRow: { marginBottom: 10 },
  budgetInfo: { flexDirection: 'row', alignItems: 'center' },
  budgetName: { fontSize: 14, fontWeight: '700', marginBottom: 6 },
  progressTrack: { height: 8, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: 4 },
  budgetPct: { fontSize: 13, fontWeight: '800', marginLeft: 10, minWidth: 38, textAlign: 'right' },
  empty: { textAlign: 'center', marginTop: 20, fontWeight: '600' },
});
