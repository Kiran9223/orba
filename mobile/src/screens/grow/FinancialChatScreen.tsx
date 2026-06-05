import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ChatMessage,
  createChatSession,
  getChatMessages,
  getChatUsage,
  getSuggestedQuestions,
  listChatSessions,
  sendChatMessage,
} from '../../api/chat';
import { getApiErrorMessage } from '../../api/errors';
import ChatComposer from '../../components/ChatComposer';
import FormattedAnalysis from '../../components/FormattedAnalysis';
import Screen from '../../components/Screen';
import ToonBadge from '../../components/ToonBadge';
import { useTheme } from '../../theme';

export default function FinancialChatScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [callsRemaining, setCallsRemaining] = useState<number | null>(null);
  const [callsLimit, setCallsLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const scrollToEnd = () => {
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  };

  const loadSession = useCallback(async () => {
    setLoading(true);
    try {
      const [usage, questions] = await Promise.all([
        getChatUsage(),
        getSuggestedQuestions(),
      ]);
      setCallsRemaining(usage.calls_remaining);
      setCallsLimit(usage.calls_limit);
      setSuggestions(questions);

      const sessions = await listChatSessions();
      let sid: string;
      if (sessions.length > 0) {
        sid = sessions[0].id;
      } else {
        const created = await createChatSession();
        sid = created.id;
      }
      setSessionId(sid);
      setMessages(await getChatMessages(sid));
    } catch (err) {
      Alert.alert('Chat', getApiErrorMessage(err, 'Could not load chat.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadSession();
    }, [loadSession]),
  );

  const startNewChat = async () => {
    try {
      const created = await createChatSession();
      setSessionId(created.id);
      setMessages([]);
      setInput('');
    } catch (err) {
      Alert.alert('Chat', getApiErrorMessage(err, 'Could not start a new chat.'));
    }
  };

  const submit = async (text: string) => {
    const content = text.trim();
    if (!content || !sessionId || sending) {
      return;
    }
    if (callsRemaining !== null && callsRemaining <= 0) {
      Alert.alert(
        'Daily limit',
        `You've used all ${callsLimit} AI messages for today. Try again tomorrow.`,
      );
      return;
    }

    setSending(true);
    setInput('');
    const optimistic: ChatMessage = {
      id: `tmp-${Date.now()}`,
      role: 'user',
      content,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    scrollToEnd();

    try {
      const result = await sendChatMessage(sessionId, content);
      setMessages((prev) => {
        const withoutTmp = prev.filter((m) => m.id !== optimistic.id);
        return [
          ...withoutTmp,
          result.user_message,
          result.assistant_message,
        ];
      });
      setCallsRemaining(result.calls_remaining);
      scrollToEnd();
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      setInput(content);
      Alert.alert('Chat', getApiErrorMessage(err, 'Could not send message.'));
    } finally {
      setSending(false);
    }
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isUser = item.role === 'user';
    return (
      <View
        style={[
          styles.bubbleWrap,
          isUser ? styles.bubbleWrapUser : styles.bubbleWrapAssistant,
        ]}
      >
        <View
          style={[
            styles.bubble,
            {
              backgroundColor: isUser ? theme.colors.primary : theme.colors.card,
              borderColor: isUser ? theme.colors.outline : theme.colors.borderSoft,
            },
          ]}
        >
          {isUser ? (
            <Text style={[styles.bubbleText, { color: theme.colors.onPrimary }]}>
              {item.content}
            </Text>
          ) : (
            <FormattedAnalysis
              text={item.content}
              color={theme.colors.text}
              muted={theme.colors.muted}
            />
          )}
        </View>
      </View>
    );
  };

  return (
    <Screen>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={[styles.back, { color: theme.colors.primary }]}>← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.colors.text }]}>Financial chat</Text>
        <TouchableOpacity onPress={() => void startNewChat()}>
          <Text style={[styles.newChat, { color: theme.colors.primary }]}>New</Text>
        </TouchableOpacity>
      </View>

      {callsRemaining !== null ? (
        <View style={styles.usageRow}>
          <ToonBadge
            label={`${callsRemaining} of ${callsLimit} today`}
            color={theme.colors.ai}
            small
          />
          <Text style={[styles.disclaimer, { color: theme.colors.muted }]}>
            Not financial advice · uses your spend & portfolio data
          </Text>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={theme.colors.primary} size="large" />
        </View>
      ) : (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior="padding"
          keyboardVerticalOffset={insets.top + 8}
        >
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(m) => m.id}
            renderItem={renderMessage}
            contentContainerStyle={styles.messageList}
            onContentSizeChange={scrollToEnd}
            ListHeaderComponent={
              messages.length === 0 ? (
                <View style={styles.suggestBlock}>
                  <Text style={[styles.suggestTitle, { color: theme.colors.text }]}>
                    Ask Orba anything
                  </Text>
                  <Text style={[styles.suggestSub, { color: theme.colors.muted }]}>
                    Answers use your real spending, net worth, and holdings.
                  </Text>
                  {suggestions.map((q) => (
                    <TouchableOpacity
                      key={q}
                      style={[
                        styles.suggestChip,
                        {
                          borderColor: theme.colors.borderSoft,
                          backgroundColor: theme.colors.card,
                        },
                      ]}
                      onPress={() => void submit(q)}
                      disabled={sending}
                    >
                      <Text style={[styles.suggestChipText, { color: theme.colors.text }]}>
                        {q}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : null
            }
            ListFooterComponent={
              sending ? (
                <View style={styles.typingRow}>
                  <ActivityIndicator color={theme.colors.ai} size="small" />
                  <Text style={[styles.typingText, { color: theme.colors.muted }]}>
                    Orba is thinking…
                  </Text>
                </View>
              ) : null
            }
          />

          <ChatComposer
            value={input}
            onChangeText={setInput}
            onSend={() => void submit(input)}
            sending={sending}
          />
        </KeyboardAvoidingView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    marginBottom: 8,
  },
  back: { fontSize: 16, fontWeight: '700', minWidth: 56 },
  title: { flex: 1, fontSize: 18, fontWeight: '900', textAlign: 'center' },
  newChat: { fontSize: 15, fontWeight: '800', minWidth: 56, textAlign: 'right' },
  usageRow: { paddingHorizontal: 16, marginBottom: 8, gap: 6 },
  disclaimer: { fontSize: 11, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  messageList: { paddingHorizontal: 16, paddingBottom: 12, flexGrow: 1 },
  suggestBlock: { gap: 10, marginBottom: 16, paddingTop: 8 },
  suggestTitle: { fontSize: 17, fontWeight: '800' },
  suggestSub: { fontSize: 13, fontWeight: '600', lineHeight: 18, marginBottom: 4 },
  suggestChip: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  suggestChipText: { fontSize: 14, fontWeight: '600' },
  bubbleWrap: { marginBottom: 10, maxWidth: '88%' },
  bubbleWrapUser: { alignSelf: 'flex-end' },
  bubbleWrapAssistant: { alignSelf: 'flex-start' },
  bubble: {
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleText: { fontSize: 14, fontWeight: '600', lineHeight: 20 },
  typingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  typingText: { fontSize: 13, fontWeight: '600' },
});
