import { useNavigation } from '@react-navigation/native';
import Constants from 'expo-constants';
import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MoreMenuRow from '../../components/MoreMenuRow';
import ThemeSwitcher from '../../components/ThemeSwitcher';
import ToonButton from '../../components/ToonButton';
import ToonCard from '../../components/ToonCard';
import Screen from '../../components/Screen';
import { useAuth } from '../../store/authStore';
import { useTheme } from '../../theme';

export default function SettingsScreen() {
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
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <View style={[styles.topBar, { borderBottomColor: theme.colors.borderSoft }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}>
          <Text style={[styles.back, { color: theme.colors.muted }]}>‹</Text>
        </TouchableOpacity>
        <Text style={[styles.topTitle, { color: theme.colors.text }]}>Settings</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.subtitle, { color: theme.colors.muted }]}>
          Profile, categories, cards & appearance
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

        <ToonCard soft style={styles.section}>
          <MoreMenuRow
            icon="🏷️"
            label="Categories"
            subtitle="Add custom expense categories"
            onPress={() => navigation.navigate('Categories' as never)}
          />
        </ToonCard>

        <ToonCard soft style={styles.section}>
          <MoreMenuRow
            icon="💳"
            label="Cards"
            subtitle="Tag expenses with debit or credit cards"
            onPress={() => navigation.navigate('PaymentMethods' as never)}
          />
        </ToonCard>

        <Text style={[styles.groupTitle, { color: theme.colors.text }]}>Appearance</Text>

        <ToonCard soft style={styles.section}>
          <ThemeSwitcher />
        </ToonCard>

        <ToonCard soft style={styles.section}>
          <Text style={[styles.sectionLabel, { color: theme.colors.muted }]}>About</Text>
          <Text style={[styles.aboutRow, { color: theme.colors.text }]}>
            Orba · v{appVersion}
          </Text>
          <Text style={[styles.aboutHint, { color: theme.colors.muted }]}>
            Your financial orbit — wellness, wealth & spend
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  back: { fontSize: 28, fontWeight: '700', width: 32 },
  topTitle: { fontSize: 16, fontWeight: '800' },
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 32,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 16,
  },
  groupTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 10,
  },
  section: { marginBottom: 14, gap: 8 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  email: { fontSize: 17, fontWeight: '800' },
  meta: { fontSize: 12, fontWeight: '600' },
  aboutRow: { fontSize: 15, fontWeight: '700' },
  aboutHint: { fontSize: 13, fontWeight: '600' },
  logoutBtn: { marginTop: 8 },
});
