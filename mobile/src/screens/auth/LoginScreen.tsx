import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../../store/authStore';
import { login } from '../../api/auth';
import { getApiErrorMessage } from '../../api/errors';
import KeyboardAwareScroll from '../../components/KeyboardAwareScroll';
import Screen from '../../components/Screen';
import ThemeSwitcher from '../../components/ThemeSwitcher';
import ToonButton from '../../components/ToonButton';
import ToonTextField from '../../components/ToonTextField';
import { formLayout } from '../../theme/form';
import { useTheme } from '../../theme';

export default function LoginScreen({ navigation }: any) {
  const theme = useTheme();
  const { setAuth } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Missing fields', 'Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      const res = await login(email.trim(), password);
      await setAuth(res.access_token, res.user_id, res.email);
    } catch (err: unknown) {
      Alert.alert('Login failed', getApiErrorMessage(err, 'Invalid credentials.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <KeyboardAwareScroll contentContainerStyle={styles.container}>
          <View style={styles.hero}>
            <View
              style={[
                styles.logoBox,
                {
                  backgroundColor: theme.colors.card,
                  borderColor: theme.colors.primary,
                  ...theme.shadow(theme.colors.primary),
                },
              ]}
            >
              <Text style={[styles.logoLetter, { color: theme.colors.primary }]}>O</Text>
            </View>
            <Text style={[styles.wordmark, { color: theme.colors.primary }]}>Orba</Text>
            <Text style={[styles.tagline, { color: theme.colors.muted }]}>
              Your financial orbit
            </Text>
          </View>

          <View style={styles.themeWrap}>
            <ThemeSwitcher compact />
          </View>

          <View style={styles.form}>
            <ToonTextField
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
            />
            <ToonTextField
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="password"
            />

            <ToonButton
              label="Log in"
              onPress={handleLogin}
              loading={loading}
              style={styles.btn}
            />

            <TouchableOpacity
              onPress={() => navigation.navigate('SignUp')}
              style={styles.link}
            >
              <Text style={[styles.linkText, { color: theme.colors.muted }]}>
                Don&apos;t have an account?{' '}
                <Text style={{ color: theme.colors.primary, fontWeight: '800' }}>
                  Sign up
                </Text>
              </Text>
            </TouchableOpacity>
          </View>
      </KeyboardAwareScroll>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: formLayout.screenPaddingH,
    paddingVertical: formLayout.screenPaddingV,
  },
  hero: {
    alignItems: 'center',
    marginBottom: formLayout.sectionGap,
  },
  logoBox: {
    width: 72,
    height: 72,
    borderRadius: 18,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  logoLetter: {
    fontSize: 40,
    fontWeight: '900',
  },
  wordmark: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 1,
  },
  tagline: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 6,
  },
  themeWrap: {
    alignItems: 'center',
    marginBottom: formLayout.sectionGap,
  },
  form: {
    gap: formLayout.fieldGap,
  },
  btn: {
    marginTop: formLayout.buttonMarginTop,
  },
  link: {
    alignItems: 'center',
    paddingVertical: formLayout.linkPaddingV,
  },
  linkText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
});
