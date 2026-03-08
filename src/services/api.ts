import Config from 'react-native-config';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {ItineraryContract} from '../types/itinerary';
import type {SelectedPlace} from '../types/places';

const CACHE_KEY = 'cached_itinerary';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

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
    const res = await fetch(`${getBaseUrl()}${path}`, {
      ...options,
      signal: controller.signal as any,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });

    if (!res.ok) {
      const body: any = await res.json().catch(() => null);
      throw new Error(
        body?.error || `Request failed with status ${res.status}`,
      );
    }

    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

interface GenerateResponse {
  itinerary: ItineraryContract;
  warnings: string[];
}

export async function generateItinerary(
  places: SelectedPlace[],
  city = 'My Itinerary',
  startTime = '9:00 AM',
): Promise<GenerateResponse> {
  return apiFetch<GenerateResponse>('/api/itinerary/generate', {
    method: 'POST',
    body: JSON.stringify({places, city, startTime}),
  });
}

export async function fetchMockItinerary(): Promise<ItineraryContract> {
  return apiFetch<ItineraryContract>('/api/mock/itinerary');
}

export async function fetchWithRetry<T>(
  fn: () => Promise<T>,
  maxAttempts = 3,
): Promise<T> {
  let lastError: Error | null = null;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < maxAttempts - 1) {
        const delay = Math.pow(2, attempt) * 1000;
        await new Promise<void>(resolve => setTimeout(resolve, delay));
      }
    }
  }
  throw lastError ?? new Error('All retry attempts failed');
}

export async function cacheItinerary(
  itinerary: ItineraryContract,
): Promise<void> {
  const payload = JSON.stringify({
    data: itinerary,
    cachedAt: Date.now(),
  });
  await AsyncStorage.setItem(CACHE_KEY, payload);
}

export async function getCachedItinerary(): Promise<{
  data: ItineraryContract;
  ageMs: number;
} | null> {
  const raw = await AsyncStorage.getItem(CACHE_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw);
    const age = Date.now() - parsed.cachedAt;
    if (age > CACHE_TTL_MS) {
      await AsyncStorage.removeItem(CACHE_KEY);
      return null;
    }
    return {data: parsed.data, ageMs: age};
  } catch {
    return null;
  }
}

export async function clearCachedItinerary(): Promise<void> {
  await AsyncStorage.removeItem(CACHE_KEY);
}
