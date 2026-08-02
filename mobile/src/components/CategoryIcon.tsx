import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';

export const CATEGORY_EMOJI: Record<string, string> = {
  'shopping-cart': '🛒',
  'tools-kitchen-2': '🍽️',
  car: '🚗',
  'device-gamepad': '🎮',
  heartbeat: '❤️',
  shirt: '👕',
  bolt: '⚡',
  plane: '✈️',
  book: '📚',
  'dots-circle': '•••',
  home: '🏠',
  music: '🎵',
  coffee: '☕',
  gym: '💪',
  gift: '🎁',
  'credit-card': '💳',
  paw: '🐾',
  baby: '👶',
  subscription: '📱',
};

export const CATEGORY_ICON_KEYS = Object.keys(CATEGORY_EMOJI);

interface Props {
  icon: string;
  color: string;
  size?: number;
}

export function categoryEmoji(icon: string): string {
  return CATEGORY_EMOJI[icon] ?? '•';
}

export default function CategoryIcon({ icon, color, size = 40 }: Props) {
  const theme = useTheme();
  const emoji = CATEGORY_EMOJI[icon] ?? '•';
  const bg = `${color}26`;

  return (
    <View
      style={[
        styles.box,
        {
          width: size,
          height: size,
          borderRadius: size * 0.28,
          backgroundColor: bg,
          borderColor: color,
          ...theme.shadow(color),
        },
      ]}
    >
      <Text style={{ fontSize: size * 0.5 }}>{emoji}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
