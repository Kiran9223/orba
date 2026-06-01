import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAuth } from '../../store/authStore';
import { login } from '../../api/auth';
import { getApiErrorMessage } from '../../api/errors';
import Screen from '../../components/Screen';
import ThemeSwitcher from '../../components/ThemeSwitcher';
import ToonButton from '../../components/ToonButton';
import { useTheme } from '../../theme';

export default function LoginScreen({ navigation }: any) {
  const theme = useTheme();
  const { setAuth } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passFocused, setPassFocused] = useState(false);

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

  const inputBorder = (focused: boolean) => ({
    borderColor: focused ? theme.colors.primary : theme.colors.borderSoft,
    borderWidth: focused ? 2 : 1.5,
  });

  return (
    <Screen edges={['top', 'left', 'right', 'bottom']}>
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        {/* Logo */}
        <View style={styles.logoWrap}>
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

        <ThemeSwitcher compact />

        {/* Inputs */}
        <View style={styles.form}>
          <TextInput
            style={[
              styles.input,
              { backgroundColor: theme.colors.card, color: theme.colors.text },
              inputBorder(emailFocused),
            ]}
            placeholder="Email"
            placeholderTextColor={theme.colors.muted}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            onFocus={() => setEmailFocused(true)}
            onBlur={() => setEmailFocused(false)}
          />
          <TextInput
            style={[
              styles.input,
              { backgroundColor: theme.colors.card, color: theme.colors.text },
              inputBorder(passFocused),
            ]}
            placeholder="Password"
            placeholderTextColor={theme.colors.muted}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            onFocus={() => setPassFocused(true)}
            onBlur={() => setPassFocused(false)}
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
              Don't have an account?{' '}
              <Text style={{ color: theme.colors.primary }}>Sign up</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 48,
  },
  logoWrap: {
    alignItems: 'center',
    marginBottom: 40,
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
    marginTop: 4,
  },
  form: {
    gap: 14,
  },
  input: {
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontWeight: '600',
  },
  btn: {
    marginTop: 6,
  },
  link: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  linkText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
