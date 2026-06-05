import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../../store/authStore';
import { signUp } from '../../api/auth';
import { getApiErrorMessage } from '../../api/errors';
import KeyboardAwareScroll from '../../components/KeyboardAwareScroll';
import Screen from '../../components/Screen';
import ThemeSwitcher from '../../components/ThemeSwitcher';
import ToonButton from '../../components/ToonButton';
import ToonTextField from '../../components/ToonTextField';
import { formLayout } from '../../theme/form';
import { useTheme } from '../../theme';

export default function SignUpScreen({ navigation }: any) {
  const theme = useTheme();
  const { setAuth } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignUp = async () => {
    if (!fullName.trim() || !email.trim() || !password) {
      Alert.alert('Missing fields', 'Please fill in all fields.');
      return;
    }
    setLoading(true);
    try {
      const res = await signUp(email.trim(), password, fullName.trim());
      await setAuth(res.access_token, res.user_id, res.email);
    } catch (err: unknown) {
      Alert.alert('Sign up failed', getApiErrorMessage(err, 'Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
      <KeyboardAwareScroll contentContainerStyle={styles.container}>
          <View style={styles.hero}>
            <Text style={[styles.title, { color: theme.colors.primary }]}>Create account</Text>
            <Text style={[styles.subtitle, { color: theme.colors.muted }]}>
              Join Orba and track your finances
            </Text>
          </View>

          <View style={styles.themeWrap}>
            <ThemeSwitcher compact />
          </View>

          <View style={styles.form}>
            <ToonTextField
              placeholder="Full name"
              value={fullName}
              onChangeText={setFullName}
              autoCapitalize="words"
              autoComplete="name"
            />
            <ToonTextField
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
            />
            <ToonTextField
              placeholder="Password (min 8 characters)"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="new-password"
            />

            <ToonButton
              label="Create account"
              onPress={handleSignUp}
              loading={loading}
              style={styles.btn}
            />

            <TouchableOpacity
              onPress={() => navigation.navigate('Login')}
              style={styles.link}
            >
              <Text style={[styles.linkText, { color: theme.colors.muted }]}>
                Already have an account?{' '}
                <Text style={{ color: theme.colors.primary, fontWeight: '800' }}>
                  Log in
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
  title: {
    fontSize: 28,
    fontWeight: '900',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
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
