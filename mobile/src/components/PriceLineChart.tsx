import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { PriceBar } from '../api/analyzer';
import type { Theme } from '../theme/tokens';

const MAX_BARS = 48;

interface Props {
  bars: PriceBar[];
  theme: Theme;
}

/** Evenly sample bars so 1Y (~250 points) fits on screen without overflowing. */
function downsampleBars(bars: PriceBar[], maxBars: number): PriceBar[] {
  if (bars.length <= maxBars) {
    return bars;
  }
  const out: PriceBar[] = [];
  for (let i = 0; i < maxBars; i++) {
    const idx = Math.min(Math.floor((i * bars.length) / maxBars), bars.length - 1);
    out.push(bars[idx]);
  }
  return out;
}

export default function PriceLineChart({ bars, theme }: Props) {
  const sampled = useMemo(() => downsampleBars(bars, MAX_BARS), [bars]);

  if (!sampled.length) {
    return (
      <Text style={[styles.empty, { color: theme.colors.muted }]}>
        No price data for this range.
      </Text>
    );
  }

  const closes = sampled.map((b) => Number(b.close) || 0);
  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const span = max - min || 1;
  const useScroll = sampled.length > 32;
  const barWidth = useScroll ? 6 : undefined;

  const chartContent = (
    <View style={[styles.chart, useScroll && styles.chartScrollInner]}>
      {closes.map((c, i) => {
        const h = Math.max(4, Math.round(((c - min) / span) * 80) + 8);
        return (
          <View
            key={`${sampled[i].timestamp}-${i}`}
            style={[
              styles.bar,
              {
                height: h,
                backgroundColor: theme.colors.ai,
                width: barWidth,
                flex: useScroll ? undefined : 1,
              },
            ]}
          />
        );
      })}
    </View>
  );

  return (
    <View style={styles.wrap}>
      {useScroll ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
        >
          {chartContent}
        </ScrollView>
      ) : (
        chartContent
      )}
      <View style={styles.labels}>
        <Text style={[styles.priceLabel, { color: theme.colors.muted }]}>
          Low ${min.toFixed(2)}
        </Text>
        {bars.length > MAX_BARS ? (
          <Text style={[styles.hint, { color: theme.colors.muted }]}>
            {MAX_BARS} of {bars.length} points
          </Text>
        ) : null}
        <Text style={[styles.priceLabel, { color: theme.colors.muted }]}>
          High ${max.toFixed(2)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6, overflow: 'hidden' },
  scroll: { maxHeight: 100 },
  scrollContent: { alignItems: 'flex-end', paddingHorizontal: 2 },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 100,
    gap: 2,
    overflow: 'hidden',
  },
  chartScrollInner: {
    minWidth: '100%',
  },
  bar: {
    borderRadius: 3,
    minWidth: 2,
  },
  labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  priceLabel: { fontSize: 10, fontWeight: '600' },
  hint: { fontSize: 9, fontWeight: '600' },
  empty: {
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 24,
  },
});
