import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme';

interface Props {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
}

export default function Screen({
  children,
  style,
  edges = ['top', 'left', 'right'],
}: Props) {
  const theme = useTheme();
  return (
    <SafeAreaView
      style={[{ flex: 1, backgroundColor: theme.colors.bg }, style]}
      edges={edges}
    >
      {children}
    </SafeAreaView>
  );
}
