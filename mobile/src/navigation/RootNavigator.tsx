import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useAuth } from '../store/authStore';
import { useTheme } from '../theme';
import AuthNavigator from './AuthNavigator';
import TrackerNavigator from './TrackerNavigator';

export default function RootNavigator() {
  const { token, isLoading } = useAuth();
  const theme = useTheme();

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.bg }}>
        <ActivityIndicator color={theme.colors.primary} size="large" />
      </View>
    );
  }

  return token ? <TrackerNavigator /> : <AuthNavigator />;
}
