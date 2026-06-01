import React from 'react';
import { StyleProp, Text, TextStyle } from 'react-native';
import { useTheme } from '../theme';

interface Props {
  amount: number;
  type: 'income' | 'expense' | 'neutral';
  style?: StyleProp<TextStyle>;
  fontSize?: number;
}

export default function AmountText({ amount, type, style, fontSize = 16 }: Props) {
  const theme = useTheme();

  const color =
    type === 'income'
      ? theme.colors.income
      : type === 'expense'
      ? theme.colors.expense
      : theme.colors.text;

  const prefix = type === 'income' ? '+' : type === 'expense' ? '-' : '';
  const value = Number(amount);
  const safe = Number.isFinite(value) ? value : 0;

  return (
    <Text style={[{ color, fontSize, fontWeight: '900' }, style]}>
      {prefix}${Math.abs(safe).toFixed(2)}
    </Text>
  );
}
