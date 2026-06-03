import React from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../theme';

interface Props {
  icon: string;
  title: string;
  subtitle: string;
  comingSoon?: boolean;
  onPress?: () => void;
}

export default function GrowTeaserCard({
  icon,
  title,
  subtitle,
  comingSoon = true,
  onPress,
}: Props) {
  const theme = useTheme();

  const handlePress = () => {
    if (onPress) {
      onPress();
      return;
    }
    if (comingSoon) {
      Alert.alert('Coming soon', `${title} is on the roadmap.`);
    }
  };

  return (
    <TouchableOpacity
      activeOpacity={comingSoon && !onPress ? 0.7 : 0.85}
      onPress={handlePress}
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.card,
          borderColor: theme.colors.borderSoft,
          opacity: comingSoon && !onPress ? 0.85 : 1,
        },
      ]}
    >
      <Text style={styles.icon}>{icon}</Text>
      <View style={styles.text}>
        <Text style={[styles.title, { color: theme.colors.text }]}>{title}</Text>
        <Text style={[styles.subtitle, { color: theme.colors.muted }]}>{subtitle}</Text>
      </View>
      {comingSoon ? (
        <View style={[styles.badge, { backgroundColor: `${theme.colors.ai}30` }]}>
          <Text style={[styles.badgeText, { color: theme.colors.ai }]}>Soon</Text>
        </View>
      ) : (
        <Text style={[styles.chevron, { color: theme.colors.muted }]}>›</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    marginBottom: 10,
    gap: 12,
  },
  icon: { fontSize: 24 },
  text: { flex: 1, gap: 2 },
  title: { fontSize: 15, fontWeight: '800' },
  subtitle: { fontSize: 12, fontWeight: '600' },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: { fontSize: 10, fontWeight: '800' },
  chevron: { fontSize: 22, fontWeight: '700' },
});
