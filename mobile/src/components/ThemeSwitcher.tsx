import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme, useThemePreference, type ThemePreference } from '../theme';

const OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'Auto' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

interface Props {
  compact?: boolean;
}

export default function ThemeSwitcher({ compact = false }: Props) {
  const theme = useTheme();
  const { preference, setPreference } = useThemePreference();

  return (
    <View style={[styles.row, compact && styles.rowCompact]}>
      {!compact && (
        <Text style={[styles.title, { color: theme.colors.muted }]}>Appearance</Text>
      )}
      <View
        style={[
          styles.track,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.borderSoft },
        ]}
      >
        {OPTIONS.map((opt) => {
          const active = preference === opt.value;
          return (
            <TouchableOpacity
              key={opt.value}
              onPress={() => void setPreference(opt.value)}
              style={[
                styles.option,
                active && {
                  backgroundColor: theme.colors.primary,
                  borderColor: theme.colors.outline,
                },
              ]}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.optionText,
                  { color: active ? theme.colors.onPrimary : theme.colors.text },
                ]}
              >
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: 8,
    marginBottom: 12,
  },
  rowCompact: {
    marginBottom: 0,
  },
  title: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  track: {
    flexDirection: 'row',
    borderRadius: 999,
    borderWidth: 1.5,
    padding: 3,
    gap: 4,
  },
  option: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  optionText: {
    fontSize: 12,
    fontWeight: '800',
  },
});
