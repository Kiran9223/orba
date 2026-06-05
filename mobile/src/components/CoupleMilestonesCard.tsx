import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { CoupleMilestone } from '../api/couple';
import ToonCard from './ToonCard';
import { useTheme } from '../theme';

interface Props {
  milestones: CoupleMilestone[];
}

export default function CoupleMilestonesCard({ milestones }: Props) {
  const theme = useTheme();

  return (
    <ToonCard soft style={styles.card}>
      <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Milestones</Text>
      <Text style={[styles.hint, { color: theme.colors.muted }]}>
        Celebrations unlock as you link, share, save, and plan together.
      </Text>

      {milestones.length === 0 ? (
        <Text style={[styles.empty, { color: theme.colors.muted }]}>
          Keep going — your first milestone is close.
        </Text>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.row}
        >
          {milestones.map((m) => (
            <View
              key={m.id}
              style={[
                styles.badge,
                {
                  backgroundColor: theme.colors.card,
                  borderColor: theme.colors.couple,
                  ...theme.shadow(theme.colors.couple),
                },
              ]}
            >
              <Text style={styles.emoji}>{m.emoji}</Text>
              <Text style={[styles.badgeTitle, { color: theme.colors.text }]} numberOfLines={2}>
                {m.title}
              </Text>
              <Text style={[styles.badgeDesc, { color: theme.colors.muted }]} numberOfLines={3}>
                {m.description}
              </Text>
            </View>
          ))}
        </ScrollView>
      )}
    </ToonCard>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 12, gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: '800' },
  hint: { fontSize: 13, fontWeight: '600', lineHeight: 18 },
  empty: { fontSize: 13, fontWeight: '600', paddingVertical: 4 },
  row: { gap: 10, paddingVertical: 4 },
  badge: {
    width: 140,
    borderRadius: 16,
    borderWidth: 2,
    padding: 12,
    gap: 6,
  },
  emoji: { fontSize: 28, textAlign: 'center' },
  badgeTitle: { fontSize: 13, fontWeight: '900', textAlign: 'center' },
  badgeDesc: { fontSize: 11, fontWeight: '600', textAlign: 'center', lineHeight: 15 },
});
