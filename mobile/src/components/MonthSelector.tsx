import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../theme';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

interface Props {
  month: number;
  year: number;
  onChange: (month: number, year: number) => void;
}

export default function MonthSelector({ month, year, onChange }: Props) {
  const theme = useTheme();

  const prev = () => {
    if (month === 1) onChange(12, year - 1);
    else onChange(month - 1, year);
  };

  const next = () => {
    if (month === 12) onChange(1, year + 1);
    else onChange(month + 1, year);
  };

  return (
    <View style={styles.row}>
      <TouchableOpacity onPress={prev} style={styles.arrow} hitSlop={12}>
        <Text style={[styles.arrowText, { color: theme.colors.primary }]}>‹</Text>
      </TouchableOpacity>
      <Text style={[styles.label, { color: theme.colors.text }]}>
        {MONTHS[month - 1]} {year}
      </Text>
      <TouchableOpacity onPress={next} style={styles.arrow} hitSlop={12}>
        <Text style={[styles.arrowText, { color: theme.colors.primary }]}>›</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  arrow: {
    paddingHorizontal: 16,
  },
  arrowText: {
    fontSize: 28,
    fontWeight: '800',
    lineHeight: 32,
  },
  label: {
    fontSize: 17,
    fontWeight: '800',
    minWidth: 160,
    textAlign: 'center',
  },
});
