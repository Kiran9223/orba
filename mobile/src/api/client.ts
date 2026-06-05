import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'orba_token';
const USER_ID_KEY = 'orba_user_id';
const EMAIL_KEY = 'orba_email';

let unauthorizedHandler: (() => void) | null = null;

export function registerUnauthorizedHandler(handler: () => void) {
  unauthorizedHandler = handler;
}

/** Default for most API calls (ms). */
export const API_TIMEOUT_MS = 15000;

/** Claude, screener, and first-run daily picks can exceed 15s. */
export const AI_REQUEST_TIMEOUT_MS = 120000;

const client = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:8000',
  headers: { 'Content-Type': 'application/json' },
  timeout: API_TIMEOUT_MS,
});

client.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await Promise.all([
        SecureStore.deleteItemAsync(TOKEN_KEY),
        SecureStore.deleteItemAsync(USER_ID_KEY),
        SecureStore.deleteItemAsync(EMAIL_KEY),
      ]);
      unauthorizedHandler?.();
    }
    return Promise.reject(error);
  },
);

/** WebSocket base URL (http→ws, https→wss) matching the REST API host. */
export function getWebSocketBaseUrl(): string {
  const http = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:8000';
  return http.replace(/^http/i, (m) => (m.toLowerCase() === 'https' ? 'wss' : 'ws'));
}

export default client;
