import { useFocusEffect } from '@react-navigation/native';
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
import { NetWorth, getNetWorth } from '../../api/portfolio';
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
import GrowTeaserCard from '../../components/GrowTeaserCard';
import QuickActionChip from '../../components/QuickActionChip';
import MonthSelector from '../../components/MonthSelector';
import Screen from '../../components/Screen';
import ToonCard from '../../components/ToonCard';
import { openAddTransaction } from '../../navigation/openAddTransaction';
import { openAnalyzer } from '../../navigation/openAnalyzer';
import { openDailyPicks } from '../../navigation/openDailyPicks';
import { openFinancialChat } from '../../navigation/openFinancialChat';
import { openPlan } from '../../navigation/openPlan';
import { openSummary } from '../../navigation/openSummary';
import { openSettings } from '../../navigation/openCoupleMode';
import { useAuth } from '../../store/authStore';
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
  const [netWorth, setNetWorth] = useState<NetWorth | null>(null);
  const [budgets, setBudgets] = useState<BudgetStatusResponse[]>([]);
  const [cashflow, setCashflow] = useState<CashflowEntryResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    try {
      const [s, b, nw] = await Promise.all([
        getMonthlySummary(month, year),
        getBudgetStatus(month, year),
        getNetWorth().catch(() => null),
      ]);
      setSummary(s);
      setBudgets(b);
      setNetWorth(nw);
      try {
        setCashflow(await getCashflowTrend(6, month, year));
      } catch {
        setCashflow([]);
      }
    } catch {
      // keep stale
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

  const onRefresh = () => {
    setRefreshing(true);
    load(true);
  };

  const overBudgetCount = budgets.filter((b) => b.percentage_used >= 100).length;
  const warnBudgetCount = budgets.filter(
    (b) => b.percentage_used >= 70 && b.percentage_used < 100,
  ).length;
  const net = summary?.net ?? summary?.net_cashflow ?? 0;
  const savingsRate =
    summary && summary.total_income > 0
      ? ((summary.total_income - summary.total_spent) / summary.total_income) * 100
      : null;

  const openAddHolding = () => {
    navigation.getParent()?.navigate('AddHoldingModal');
  };

  const goWealthTab = () => {
    navigation.navigate('Wealth');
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
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
          />
        }
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <View style={styles.headerText}>
            <Text style={[styles.greeting, { color: theme.colors.text }]}>
              Hey {displayName} 👋
            </Text>
            <Text style={[styles.tagline, { color: theme.colors.muted }]}>
              Your financial orbit
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => openSettings(navigation)}
            style={[
              styles.settingsBtn,
              {
                backgroundColor: theme.colors.card,
                borderColor: theme.colors.borderSoft,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Settings"
            hitSlop={8}
          >
            <Text style={styles.settingsIcon}>⚙️</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity activeOpacity={0.9} onPress={goWealthTab}>
          <ToonCard accent={theme.colors.ai} style={styles.heroCard}>
            <Text style={[styles.heroLabel, { color: theme.colors.muted }]}>
              Net worth
            </Text>
            <AmountText
              amount={netWorth?.net_worth ?? 0}
              type="neutral"
              fontSize={34}
            />
            {netWorth ? (
              <Text style={[styles.heroMeta, { color: theme.colors.muted }]}>
                Invested ${netWorth.portfolio_value.toFixed(0)} · Cash est. $
                {netWorth.cash_estimate.toFixed(0)}
              </Text>
            ) : (
              <Text style={[styles.heroMeta, { color: theme.colors.muted }]}>
                Add holdings on the Wealth tab
              </Text>
            )}
          </ToonCard>
        </TouchableOpacity>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.actionsRow}
        >
          <QuickActionChip
            icon="➕"
            label="Log"
            onPress={() => openAddTransaction(navigation)}
          />
          <QuickActionChip icon="📈" label="Stock" onPress={openAddHolding} />
          <QuickActionChip
            icon="📊"
            label="Summary"
            onPress={() => openSummary(navigation)}
          />
          <QuickActionChip icon="🎯" label="Plan" onPress={() => openPlan(navigation)} />
        </ScrollView>

        <MonthSelector
          month={month}
          year={year}
          onChange={(m, y) => {
            setMonth(m);
            setYear(y);
          }}
        />

        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          This month
        </Text>
        <View style={styles.cardsRow}>
          <ToonCard accent={theme.colors.primary} style={styles.halfCard}>
            <Text style={[styles.cardLabel, { color: theme.colors.muted }]}>
              Net flow
            </Text>
            <AmountText amount={net} type={net >= 0 ? 'income' : 'expense'} fontSize={22} />
          </ToonCard>
          <ToonCard accent={theme.colors.expense} style={styles.halfCard}>
            <Text style={[styles.cardLabel, { color: theme.colors.muted }]}>Spent</Text>
            <AmountText amount={summary?.total_spent ?? 0} type="expense" fontSize={22} />
          </ToonCard>
        </View>

        {summary ? (
          <Text style={[styles.vsText, { color: theme.colors.muted }]}>
            {summary.vs_last_month_pct >= 0 ? '+' : ''}
            {summary.vs_last_month_pct.toFixed(1)}% spend vs last month
            {savingsRate !== null ? ` · ${savingsRate.toFixed(0)}% saved` : ''}
          </Text>
        ) : null}

        <TouchableOpacity activeOpacity={0.85} onPress={() => openPlan(navigation)}>
          <ToonCard soft style={styles.planCard}>
            <View style={styles.planRow}>
              <Text style={[styles.planTitle, { color: theme.colors.text }]}>
                Plan & budgets
              </Text>
              <Text style={[styles.planChevron, { color: theme.colors.muted }]}>›</Text>
            </View>
            <Text style={[styles.planSub, { color: theme.colors.muted }]}>
              {budgets.length === 0
                ? 'Set limits per category'
                : overBudgetCount > 0
                  ? `${overBudgetCount} over limit · ${budgets.length} active`
                  : warnBudgetCount > 0
                    ? `${warnBudgetCount} nearing limit · ${budgets.length} active`
                    : `${budgets.length} budgets on track`}
            </Text>
          </ToonCard>
        </TouchableOpacity>

        <ToonCard soft style={styles.chartCard}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Cashflow
          </Text>
          <Text style={[styles.chartSubtitle, { color: theme.colors.muted }]}>
            Last 6 months
          </Text>
          <CashflowTrendChart entries={cashflow} theme={theme} />
        </ToonCard>

        <Text style={[styles.sectionTitle, styles.growHeader, { color: theme.colors.text }]}>
          Grow
        </Text>
        <Text style={[styles.growSub, { color: theme.colors.muted }]}>
          Markets, picks & AI coach
        </Text>
        <GrowTeaserCard
          icon="🔍"
          title="Stock analyzer"
          subtitle="Charts, fundamentals & sentiment"
          comingSoon={false}
          onPress={() => openAnalyzer(navigation)}
        />
        <GrowTeaserCard
          icon="⭐"
          title="Daily picks"
          subtitle="Top 5 screened · AI rationale"
          comingSoon={false}
          onPress={() => openDailyPicks(navigation)}
        />
        <GrowTeaserCard
          icon="💬"
          title="Financial chat"
          subtitle="Ask Orba with your spend & portfolio context"
          comingSoon={false}
          onPress={() => openFinancialChat(navigation)}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { paddingHorizontal: 16, paddingBottom: 32 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingTop: 8,
    paddingBottom: 12,
    gap: 12,
  },
  headerText: { flex: 1 },
  settingsBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  settingsIcon: { fontSize: 22 },
  greeting: { fontSize: 22, fontWeight: '900' },
  tagline: { fontSize: 13, fontWeight: '600', marginTop: 2 },
  heroCard: { marginBottom: 14 },
  heroLabel: { fontSize: 12, fontWeight: '700', marginBottom: 4 },
  heroMeta: { fontSize: 12, fontWeight: '600', marginTop: 8 },
  actionsRow: { gap: 10, paddingBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginBottom: 8 },
  cardsRow: { flexDirection: 'row', gap: 12, marginBottom: 8 },
  halfCard: { flex: 1 },
  cardLabel: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
  vsText: { fontSize: 12, fontWeight: '600', marginBottom: 14, textAlign: 'center' },
  planCard: { marginBottom: 16 },
  planRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  planTitle: { fontSize: 15, fontWeight: '800' },
  planChevron: { fontSize: 22, fontWeight: '700' },
  planSub: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  chartCard: { marginBottom: 20, gap: 8 },
  chartSubtitle: { fontSize: 11, fontWeight: '600', marginBottom: 4 },
  growHeader: { marginTop: 4, marginBottom: 4 },
  growSub: { fontSize: 12, fontWeight: '600', marginBottom: 12 },
});
