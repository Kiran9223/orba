import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';

interface Props {
  label: string;
  color: string;
  icon?: string;
  small?: boolean;
  selected?: boolean;
}

export default function ToonBadge({ label, color, icon, small = false, selected = true }: Props) {
  const theme = useTheme();
  const backgroundColor = selected ? `${color}40` : theme.colors.card;
  const borderColor = selected ? color : theme.colors.borderSoft;
  const textColor = theme.colors.text;

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor,
          borderColor,
          borderWidth: selected ? 2 : 1.5,
          borderRadius: small ? 999 : 12,
          paddingVertical: small ? 6 : 8,
          paddingHorizontal: small ? 10 : 12,
        },
      ]}
    >
      {icon ? (
        <Text style={[styles.icon, small && styles.iconSmall]}>{icon}</Text>
      ) : null}
      <Text
        style={[styles.label, { color: textColor }, small && styles.labelSmall]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    maxWidth: 160,
  },
  icon: {
    fontSize: 14,
    marginRight: 4,
  },
  iconSmall: {
    fontSize: 11,
    marginRight: 3,
  },
  label: {
    fontSize: 13,
    fontWeight: '800',
    flexShrink: 1,
  },
  labelSmall: {
    fontSize: 12,
  },
});
