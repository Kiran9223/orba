import React from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formInput } from '../theme/form';
import { useTheme } from '../theme';

interface Props {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  sending: boolean;
  placeholder?: string;
}

export default function ChatComposer({
  value,
  onChangeText,
  onSend,
  sending,
  placeholder = 'Ask about spending, savings, portfolio…',
}: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const canSend = value.trim().length > 0 && !sending;

  return (
    <View
      style={[
        styles.bar,
        {
          paddingBottom: Math.max(insets.bottom, 12),
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.outline,
        },
      ]}
    >
      <View style={styles.row}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.muted}
          style={[
            styles.input,
            {
              color: theme.colors.text,
              borderColor: theme.colors.borderSoft,
              backgroundColor: theme.colors.card,
            },
          ]}
          multiline
          maxLength={4000}
          editable={!sending}
        />
        <TouchableOpacity
          style={[
            styles.sendBtn,
            {
              backgroundColor: theme.colors.ai,
              borderColor: theme.colors.outline,
              opacity: canSend ? 1 : 0.45,
            },
          ]}
          onPress={onSend}
          disabled={!canSend}
        >
          <Text style={[styles.sendLabel, { color: '#FFFFFF' }]}>Send</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderTopWidth: 2,
    paddingTop: 12,
    paddingHorizontal: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  input: {
    flex: 1,
    minHeight: 48,
    maxHeight: 120,
    borderWidth: formInput.borderWidth,
    borderRadius: formInput.borderRadius,
    paddingHorizontal: formInput.paddingHorizontal,
    paddingVertical: 12,
    fontSize: 15,
    fontWeight: formInput.fontWeight,
  },
  sendBtn: {
    borderRadius: formInput.borderRadius,
    borderWidth: 2,
    paddingHorizontal: 18,
    paddingVertical: 13,
    minHeight: 48,
    justifyContent: 'center',
  },
  sendLabel: { fontSize: 15, fontWeight: '800' },
});
