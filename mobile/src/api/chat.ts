import client, { AI_REQUEST_TIMEOUT_MS } from './client';

export interface ChatSession {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  message_count: number;
}

export interface ChatMessage {
  id: string;
  role: string;
  content: string;
  created_at: string;
}

export interface ChatSendResult {
  user_message: ChatMessage;
  assistant_message: ChatMessage;
  calls_remaining: number;
  calls_limit: number;
}

export async function getSuggestedQuestions(): Promise<string[]> {
  const { data } = await client.get<{ questions: string[] }>(
    '/api/v1/chat/suggested-questions',
  );
  return data.questions;
}

export async function getChatUsage(): Promise<{ calls_remaining: number; calls_limit: number }> {
  const { data } = await client.get<{ calls_remaining: number; calls_limit: number }>(
    '/api/v1/chat/usage',
  );
  return data;
}

export async function listChatSessions(): Promise<ChatSession[]> {
  const { data } = await client.get<ChatSession[]>('/api/v1/chat/sessions');
  return data;
}

export async function createChatSession(title?: string): Promise<ChatSession> {
  const { data } = await client.post<ChatSession>('/api/v1/chat/sessions', title ? { title } : {});
  return data;
}

export async function getChatMessages(sessionId: string): Promise<ChatMessage[]> {
  const { data } = await client.get<ChatMessage[]>(
    `/api/v1/chat/sessions/${sessionId}/messages`,
  );
  return data;
}

export async function sendChatMessage(
  sessionId: string,
  content: string,
): Promise<ChatSendResult> {
  const { data } = await client.post<ChatSendResult>(
    `/api/v1/chat/sessions/${sessionId}/messages`,
    { content, stream: false },
    { timeout: AI_REQUEST_TIMEOUT_MS },
  );
  return data;
}
