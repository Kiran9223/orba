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
import { signUp } from '../../api/auth';
import { getApiErrorMessage } from '../../api/errors';
import Screen from '../../components/Screen';
import ThemeSwitcher from '../../components/ThemeSwitcher';
import ToonButton from '../../components/ToonButton';
import { useTheme } from '../../theme';

export default function SignUpScreen({ navigation }: any) {
  const theme = useTheme();
  const { setAuth } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);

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

  const inputStyle = (field: string) => ({
    borderColor: focused === field ? theme.colors.primary : theme.colors.borderSoft,
    borderWidth: focused === field ? 2 : 1.5,
    backgroundColor: theme.colors.card,
    color: theme.colors.text,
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
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.primary }]}>Create account</Text>
          <Text style={[styles.subtitle, { color: theme.colors.muted }]}>
            Join Orba and track your finances
          </Text>
        </View>

        <ThemeSwitcher compact />

        <View style={styles.form}>
          <TextInput
            style={[styles.input, inputStyle('name')]}
            placeholder="Full name"
            placeholderTextColor={theme.colors.muted}
            value={fullName}
            onChangeText={setFullName}
            autoCapitalize="words"
            onFocus={() => setFocused('name')}
            onBlur={() => setFocused(null)}
          />
          <TextInput
            style={[styles.input, inputStyle('email')]}
            placeholder="Email"
            placeholderTextColor={theme.colors.muted}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            onFocus={() => setFocused('email')}
            onBlur={() => setFocused(null)}
          />
          <TextInput
            style={[styles.input, inputStyle('pass')]}
            placeholder="Password (min 8 characters)"
            placeholderTextColor={theme.colors.muted}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            onFocus={() => setFocused('pass')}
            onBlur={() => setFocused(null)}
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
              <Text style={{ color: theme.colors.primary }}>Log in</Text>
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
  header: {
    marginBottom: 32,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 6,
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
