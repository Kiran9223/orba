import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ScrollViewProps,
  StyleProp,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface Props extends ScrollViewProps {
  children: React.ReactNode;
  footer?: React.ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

/**
 * Scroll + keyboard avoidance so focused inputs stay visible above the keyboard.
 */
export default function KeyboardAwareScroll({
  children,
  footer,
  contentContainerStyle,
  ...scrollProps
}: Props) {
  const insets = useSafeAreaInsets();
  const offset = Platform.OS === 'ios' ? insets.top + 8 : 0;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior="padding"
      keyboardVerticalOffset={offset}
    >
      <ScrollView
        {...scrollProps}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[styles.content, contentContainerStyle]}
        showsVerticalScrollIndicator={scrollProps.showsVerticalScrollIndicator ?? false}
      >
        {children}
      </ScrollView>
      {footer}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1 },
});
