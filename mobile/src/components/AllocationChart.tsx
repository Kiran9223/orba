import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PolarChart, Pie } from 'victory-native';
import AmountText from './AmountText';
import ToonCard from './ToonCard';
import { holdingColor } from '../constants/holdingColors';
import { Theme } from '../theme/tokens';

export interface AllocationSlice {
  symbol: string;
  market_value: number;
  percentage: number;
}

interface Props {
  allocation: AllocationSlice[];
  theme: Theme;
}

export default function AllocationChart({ allocation, theme }: Props) {
  const slices = allocation.filter((a) => a.market_value > 0);
  if (slices.length === 0) {
    return null;
  }

  const pieData = slices.map((a) => ({
    label: a.symbol,
    value: a.market_value,
    color: holdingColor(a.symbol),
  }));

  return (
    <ToonCard soft style={styles.card}>
      <Text style={[styles.title, { color: theme.colors.text }]}>Allocation</Text>
      <View style={styles.chartWrap}>
        <PolarChart data={pieData} labelKey="label" valueKey="value" colorKey="color">
          <Pie.Chart innerRadius="50%">
            {({ slice }) => <Pie.Slice />}
          </Pie.Chart>
        </PolarChart>
      </View>
      {slices.map((a) => (
        <View
          key={a.symbol}
          style={[styles.legendRow, { borderBottomColor: theme.colors.borderSoft }]}
        >
          <View
            style={[styles.dot, { backgroundColor: holdingColor(a.symbol) }]}
          />
          <Text style={[styles.symbol, { color: theme.colors.text }]}>{a.symbol}</Text>
          <Text style={[styles.pct, { color: theme.colors.muted }]}>
            {a.percentage.toFixed(1)}%
          </Text>
          <AmountText amount={a.market_value} type="neutral" fontSize={14} />
        </View>
      ))}
    </ToonCard>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 16 },
  title: { fontSize: 16, fontWeight: '800', marginBottom: 8 },
  chartWrap: { height: 200, marginBottom: 8 },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    gap: 10,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  symbol: { flex: 1, fontSize: 14, fontWeight: '800' },
  pct: { fontSize: 13, fontWeight: '600', minWidth: 44, textAlign: 'right' },
});
