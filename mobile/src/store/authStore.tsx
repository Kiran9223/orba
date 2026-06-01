import React, { createContext, useCallback, useContext, useEffect, useReducer } from 'react';
import * as SecureStore from 'expo-secure-store';
import { registerUnauthorizedHandler } from '../api/client';

const TOKEN_KEY = 'orba_token';
const USER_ID_KEY = 'orba_user_id';
const EMAIL_KEY = 'orba_email';

interface AuthState {
  token: string | null;
  userId: string | null;
  email: string | null;
  isLoading: boolean;
}

type AuthAction =
  | { type: 'SET_AUTH'; token: string; userId: string; email: string | null }
  | { type: 'CLEAR_AUTH' }
  | { type: 'SET_LOADING'; isLoading: boolean };

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'SET_AUTH':
      return {
        token: action.token,
        userId: action.userId,
        email: action.email,
        isLoading: false,
      };
    case 'CLEAR_AUTH':
      return { token: null, userId: null, email: null, isLoading: false };
    case 'SET_LOADING':
      return { ...state, isLoading: action.isLoading };
    default:
      return state;
  }
}

interface AuthContextValue extends AuthState {
  setAuth: (token: string, userId: string, email?: string | null) => Promise<void>;
  clearAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, {
    token: null,
    userId: null,
    email: null,
    isLoading: true,
  });

  const clearAuth = useCallback(async () => {
    await Promise.all([
      SecureStore.deleteItemAsync(TOKEN_KEY),
      SecureStore.deleteItemAsync(USER_ID_KEY),
      SecureStore.deleteItemAsync(EMAIL_KEY),
    ]);
    dispatch({ type: 'CLEAR_AUTH' });
  }, []);

  const setAuth = useCallback(async (token: string, userId: string, email?: string | null) => {
    const writes: Promise<void>[] = [
      SecureStore.setItemAsync(TOKEN_KEY, token),
      SecureStore.setItemAsync(USER_ID_KEY, userId),
    ];
    if (email) {
      writes.push(SecureStore.setItemAsync(EMAIL_KEY, email));
    } else {
      writes.push(SecureStore.deleteItemAsync(EMAIL_KEY));
    }
    await Promise.all(writes);
    dispatch({ type: 'SET_AUTH', token, userId, email: email ?? null });
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const [token, userId, email] = await Promise.all([
          SecureStore.getItemAsync(TOKEN_KEY),
          SecureStore.getItemAsync(USER_ID_KEY),
          SecureStore.getItemAsync(EMAIL_KEY),
        ]);
        if (token && userId) {
          dispatch({ type: 'SET_AUTH', token, userId, email });
        } else {
          if (token || userId || email) {
            await clearAuth();
          } else {
            dispatch({ type: 'SET_LOADING', isLoading: false });
          }
        }
      } catch {
        dispatch({ type: 'SET_LOADING', isLoading: false });
      }
    })();
  }, [clearAuth]);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      void clearAuth();
    });
  }, [clearAuth]);

  return (
    <AuthContext.Provider value={{ ...state, setAuth, clearAuth }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
