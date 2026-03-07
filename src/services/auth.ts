import AsyncStorage from '@react-native-async-storage/async-storage';
import Config from 'react-native-config';

export interface SessionData {
  access_token: string;
  refresh_token?: string;
}

export interface ProfileData {
  id: string;
  email: string;
  name: string;
  homeCity: string;
  preferences: string[];
  createdAt: string;
}

interface SignupResponse {
  session: SessionData | null;
  user: {
    id: string;
    email: string;
    name: string;
  };
}

interface LoginResponse {
  session: SessionData | null;
  user: {
    id: string;
    email: string;
  };
}

const TOKEN_KEY = 'travel_ai_access_token';

function getBaseUrl(): string {
  return Config.API_BASE_URL || 'http://localhost:3000';
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  timeoutMs = 15000,
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${getBaseUrl()}${path}`, {
      ...options,
      signal: controller.signal as any,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });

    if (!response.ok) {
      const body: any = await response.json().catch(() => null);
      throw new Error(
        body?.details || body?.error || `Request failed (${response.status})`,
      );
    }

    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function signupRequest(
  name: string,
  email: string,
  password: string,
): Promise<SignupResponse> {
  return apiFetch<SignupResponse>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({name, email, password}),
  });
}

export async function loginRequest(
  email: string,
  password: string,
): Promise<LoginResponse> {
  return apiFetch<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({email, password}),
  });
}

export async function meRequest(accessToken: string): Promise<ProfileData> {
  return apiFetch<ProfileData>('/api/auth/me', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
}

export async function updateMeRequest(
  accessToken: string,
  updates: Partial<Pick<ProfileData, 'name' | 'homeCity' | 'preferences'>>,
): Promise<ProfileData> {
  return apiFetch<ProfileData>('/api/auth/me', {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(updates),
  });
}

export async function saveAccessToken(token: string): Promise<void> {
  await AsyncStorage.setItem(TOKEN_KEY, token);
}

export async function getAccessToken(): Promise<string | null> {
  return AsyncStorage.getItem(TOKEN_KEY);
}

export async function clearAccessToken(): Promise<void> {
  await AsyncStorage.removeItem(TOKEN_KEY);
}
