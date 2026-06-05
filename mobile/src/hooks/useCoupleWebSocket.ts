import { useEffect, useRef } from 'react';
import * as SecureStore from 'expo-secure-store';
import { getWebSocketBaseUrl } from '../api/client';

const TOKEN_KEY = 'orba_token';

/**
 * Subscribe to couple sync events; calls onEvent when partner activity arrives.
 */
export function useCoupleWebSocket(
  enabled: boolean,
  coupleId: string | null | undefined,
  onEvent: () => void,
): void {
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    if (!enabled || !coupleId) {
      return;
    }

    let cancelled = false;
    let socket: WebSocket | null = null;

    void (async () => {
      const token = await SecureStore.getItemAsync(TOKEN_KEY);
      if (!token || cancelled) {
        return;
      }
      const url = `${getWebSocketBaseUrl()}/api/v1/couple/ws?token=${encodeURIComponent(token)}`;
      socket = new WebSocket(url);
      socket.onmessage = () => {
        onEventRef.current();
      };
      socket.onerror = () => {};
    })();

    return () => {
      cancelled = true;
      socket?.close();
    };
  }, [enabled, coupleId]);
}
