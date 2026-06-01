import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import CategoryIcon, { categoryEmoji } from './CategoryIcon';
import { useTheme } from '../theme';

interface Props {
  label: string;
  color: string;
  icon?: string;
  selected?: boolean;
  onPress?: () => void;
  showIcon?: boolean;
  compact?: boolean;
}

export default function CategoryChip({
  label,
  color,
  icon,
  selected = false,
  onPress,
  showIcon = true,
  compact = false,
}: Props) {
  const theme = useTheme();
  const borderColor = selected ? color : theme.colors.borderSoft;
  const backgroundColor = selected
    ? `${color}40`
    : theme.colors.card;
  const textColor = theme.colors.text;

  const content = (
    <View
      style={[
        styles.chip,
        compact && styles.chipCompact,
        {
          backgroundColor,
          borderColor,
          borderWidth: selected ? 2 : 1.5,
        },
      ]}
    >
      {showIcon && icon ? (
        <Text style={[styles.emoji, compact && styles.emojiCompact]}>
          {categoryEmoji(icon)}
        </Text>
      ) : null}
      <Text
        style={[
          styles.label,
          compact && styles.labelCompact,
          { color: textColor },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );

  if (!onPress) return content;

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.75} style={styles.touchable}>
      {content}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  touchable: {
    maxWidth: 140,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    gap: 6,
  },
  chipCompact: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  emoji: {
    fontSize: 16,
  },
  emojiCompact: {
    fontSize: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '800',
    flexShrink: 1,
  },
  labelCompact: {
    fontSize: 12,
  },
});
