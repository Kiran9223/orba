import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { CashflowEntryResponse } from '../api/tracker';
import type { Theme } from '../theme/tokens';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

interface Props {
  entries: CashflowEntryResponse[];
  theme: Theme;
}

function toAmount(value: number | string | undefined): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

export default function CashflowTrendChart({ entries, theme }: Props) {
  const rows = entries.map((e) => ({
    key: `${e.year}-${e.month}`,
    label: MONTHS[e.month - 1] ?? '?',
    income: toAmount(e.income),
    spent: toAmount(e.spent),
  }));

  const max = Math.max(...rows.flatMap((r) => [r.income, r.spent]), 0);
  const hasData = rows.some((r) => r.income > 0 || r.spent > 0);

  if (!entries.length) {
    return (
      <Text style={[styles.empty, { color: theme.colors.muted }]}>
        Trend data is not available right now.
      </Text>
    );
  }

  if (!hasData) {
    return (
      <Text style={[styles.empty, { color: theme.colors.muted }]}>
        No income or spending in this 6-month window. Add transactions for the selected
        month to see bars here.
      </Text>
    );
  }

  const barHeight = (value: number) => {
    if (value <= 0) return 0;
    return Math.max(6, Math.round((value / max) * 88));
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.barsRow}>
        {rows.map((row) => (
          <View key={row.key} style={styles.monthCol}>
            <View style={styles.barPair}>
              <View
                style={[
                  styles.bar,
                  {
                    height: barHeight(row.income),
                    backgroundColor: theme.colors.income,
                  },
                ]}
              />
              <View
                style={[
                  styles.bar,
                  {
                    height: barHeight(row.spent),
                    backgroundColor: theme.colors.expense,
                  },
                ]}
              />
            </View>
            <Text style={[styles.monthLabel, { color: theme.colors.muted }]}>{row.label}</Text>
          </View>
        ))}
      </View>
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: theme.colors.income }]} />
          <Text style={[styles.legendText, { color: theme.colors.muted }]}>Income</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: theme.colors.expense }]} />
          <Text style={[styles.legendText, { color: theme.colors.muted }]}>Expenses</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  barsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    minHeight: 100,
    paddingTop: 8,
  },
  monthCol: {
    flex: 1,
    alignItems: 'center',
  },
  barPair: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
    height: 92,
  },
  bar: {
    width: 10,
    borderRadius: 4,
    minHeight: 0,
  },
  monthLabel: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 6,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 12,
    fontWeight: '600',
  },
  empty: {
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 20,
    lineHeight: 20,
  },
});
