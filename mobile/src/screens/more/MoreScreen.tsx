import Constants from 'expo-constants';
import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';
import MoreMenuRow from '../../components/MoreMenuRow';
import ThemeSwitcher from '../../components/ThemeSwitcher';
import { openSummary } from '../../navigation/openSummary';
import ToonButton from '../../components/ToonButton';
import ToonCard from '../../components/ToonCard';
import Screen from '../../components/Screen';
import { useAuth } from '../../store/authStore';
import { useTheme } from '../../theme';

export default function MoreScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const { email, userId, clearAuth } = useAuth();
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';

  const handleLogout = () => {
    Alert.alert('Log out?', 'You will need to sign in again to use Orba.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: () => {
          void clearAuth();
        },
      },
    ]);
  };

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.title, { color: theme.colors.text }]}>More</Text>
        <Text style={[styles.subtitle, { color: theme.colors.muted }]}>
          Profile, appearance & account
        </Text>

        <ToonCard accent={theme.colors.primary} style={styles.section}>
          <Text style={[styles.sectionLabel, { color: theme.colors.muted }]}>Profile</Text>
          <Text style={[styles.email, { color: theme.colors.text }]} numberOfLines={1}>
            {email ?? 'Signed in'}
          </Text>
          {userId ? (
            <Text style={[styles.meta, { color: theme.colors.muted }]} numberOfLines={1}>
              ID · {userId.slice(0, 8)}…
            </Text>
          ) : null}
        </ToonCard>

        <Text style={[styles.groupTitle, { color: theme.colors.text }]}>Insights</Text>

        <ToonCard soft style={styles.section}>
          <MoreMenuRow
            icon="📊"
            label="Monthly summary"
            subtitle="Spending breakdown & donut chart"
            onPress={() => openSummary(navigation)}
          />
        </ToonCard>

        <Text style={[styles.groupTitle, { color: theme.colors.text }]}>Settings</Text>

        <ToonCard soft style={styles.section}>
          <ThemeSwitcher />
        </ToonCard>

        <ToonCard soft style={styles.section}>
          <Text style={[styles.sectionLabel, { color: theme.colors.muted }]}>About</Text>
          <Text style={[styles.aboutRow, { color: theme.colors.text }]}>
            Orba · v{appVersion}
          </Text>
          <Text style={[styles.aboutHint, { color: theme.colors.muted }]}>
            Module 1 — Money tracker
          </Text>
        </ToonCard>

        <ToonButton
          label="Log out"
          onPress={handleLogout}
          color={theme.colors.expense}
          textColor="#FFFFFF"
          style={styles.logoutBtn}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 32,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
    marginBottom: 20,
  },
  groupTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 10,
  },
  section: {
    marginBottom: 14,
    gap: 8,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  email: {
    fontSize: 17,
    fontWeight: '800',
  },
  meta: {
    fontSize: 12,
    fontWeight: '600',
  },
  aboutRow: {
    fontSize: 15,
    fontWeight: '700',
  },
  aboutHint: {
    fontSize: 13,
    fontWeight: '600',
  },
  logoutBtn: {
    marginTop: 8,
  },
});
