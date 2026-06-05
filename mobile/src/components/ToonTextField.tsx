import React, { useState } from 'react';
import {
  StyleProp,
  StyleSheet,
  TextInput,
  TextInputProps,
  TextStyle,
  ViewStyle,
} from 'react-native';
import { formInput } from '../theme/form';
import { useTheme } from '../theme';

interface Props extends Omit<TextInputProps, 'style'> {
  style?: StyleProp<TextStyle>;
  containerStyle?: StyleProp<ViewStyle>;
}

export default function ToonTextField({
  style,
  containerStyle,
  onFocus,
  onBlur,
  ...rest
}: Props) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <TextInput
      {...rest}
      placeholderTextColor={rest.placeholderTextColor ?? theme.colors.muted}
      onFocus={(e) => {
        setFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        onBlur?.(e);
      }}
      style={[
        styles.input,
        {
          backgroundColor: theme.colors.card,
          color: theme.colors.text,
          borderColor: focused ? theme.colors.primary : theme.colors.borderSoft,
          borderWidth: focused ? formInput.borderWidthFocused : formInput.borderWidth,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    borderRadius: formInput.borderRadius,
    paddingHorizontal: formInput.paddingHorizontal,
    paddingVertical: formInput.paddingVertical,
    fontSize: formInput.fontSize,
    fontWeight: formInput.fontWeight,
  },
});
