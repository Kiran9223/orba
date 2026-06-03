import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useTheme } from '../theme';

interface Props {
  icon: string;
  label: string;
  onPress: () => void;
}

export default function QuickActionChip({ icon, label, onPress }: Props) {
  const theme = useTheme();

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={[
        styles.chip,
        {
          backgroundColor: theme.colors.card,
          borderColor: theme.colors.borderSoft,
        },
      ]}
    >
      <Text style={styles.icon}>{icon}</Text>
      <Text style={[styles.label, { color: theme.colors.text }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    minWidth: 88,
    gap: 4,
  },
  icon: { fontSize: 22 },
  label: { fontSize: 11, fontWeight: '800' },
});
