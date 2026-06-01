import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useTheme } from '../theme';

interface Props {
  accent?: string;
  soft?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

export default function ToonCard({ accent, soft = false, style, children }: Props) {
  const theme = useTheme();
  const resolvedAccent = accent ?? theme.colors.outline;

  const cardStyle: ViewStyle = soft
    ? {
        backgroundColor: theme.colors.card,
        borderRadius: 18,
        borderWidth: 1.5,
        borderColor: theme.colors.borderSoft,
        padding: 16,
      }
    : {
        backgroundColor: theme.colors.card,
        borderRadius: 18,
        padding: 16,
        ...theme.toonBorder(resolvedAccent),
        ...theme.shadow(resolvedAccent),
      };

  return <View style={[cardStyle, style]}>{children}</View>;
}

const _styles = StyleSheet.create({});
