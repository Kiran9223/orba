import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { PortfolioPerformanceEntry } from '../api/portfolio';
import type { Theme } from '../theme/tokens';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

interface Props {
  entries: PortfolioPerformanceEntry[];
  theme: Theme;
}

export default function PortfolioPerformanceChart({ entries, theme }: Props) {
  const rows = entries.map((e) => ({
    key: `${e.year}-${e.month}`,
    label: MONTHS[e.month - 1] ?? '?',
    value: Number(e.market_value) || 0,
    cost: Number(e.cost_basis) || 0,
  }));

  const max = Math.max(...rows.flatMap((r) => [r.value, r.cost]), 0);
  const hasData = rows.some((r) => r.value > 0 || r.cost > 0);

  if (!entries.length) {
    return (
      <Text style={[styles.empty, { color: theme.colors.muted }]}>
        Performance data is not available right now.
      </Text>
    );
  }

  if (!hasData) {
    return (
      <Text style={[styles.empty, { color: theme.colors.muted }]}>
        Add holdings and trades to see how your portfolio value changed over time.
      </Text>
    );
  }

  const barHeight = (v: number) => {
    if (v <= 0) return 0;
    return Math.max(6, Math.round((v / max) * 88));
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
                    height: barHeight(row.value),
                    backgroundColor: theme.colors.ai,
                  },
                ]}
              />
              <View
                style={[
                  styles.bar,
                  styles.costBar,
                  {
                    height: barHeight(row.cost),
                    backgroundColor: theme.colors.muted,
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
          <View style={[styles.dot, { backgroundColor: theme.colors.ai }]} />
          <Text style={[styles.legendText, { color: theme.colors.muted }]}>Value</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: theme.colors.muted }]} />
          <Text style={[styles.legendText, { color: theme.colors.muted }]}>Cost basis</Text>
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
  monthCol: { flex: 1, alignItems: 'center' },
  barPair: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
    height: 92,
  },
  bar: { width: 10, borderRadius: 4 },
  costBar: { opacity: 0.55 },
  monthLabel: { fontSize: 10, fontWeight: '700', marginTop: 6 },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 20 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 12, fontWeight: '600' },
  empty: {
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 20,
    lineHeight: 20,
  },
});
