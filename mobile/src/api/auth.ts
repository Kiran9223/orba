import client from './client';

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user_id: string;
  email: string;
  full_name: string | null;
}

export async function signUp(
  email: string,
  password: string,
  fullName: string,
): Promise<AuthResponse> {
  const { data } = await client.post<AuthResponse>('/api/v1/auth/signup', {
    email,
    password,
    full_name: fullName,
  });
  return data;
}

export async function login(
  email: string,
  password: string,
): Promise<AuthResponse> {
  const { data } = await client.post<AuthResponse>('/api/v1/auth/login', {
    email,
    password,
  });
  return data;
}
