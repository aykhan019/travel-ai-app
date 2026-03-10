/**
 * Global constants — API keys, feature flags, defaults.
 * Values are read from .env where available; fallbacks are provided.
 */
import Config from 'react-native-config';

/* ─── API Keys ─── */
export const MAPBOX_TOKEN: string =
  Config.MAPBOX_PUBLIC_TOKEN || 'pk.your_token_here';

/**
 * Gemini API key for the "Milo" AI assistant.
 * Set GEMINI_API_KEY in your .env file.
 */
export const GEMINI_API_KEY: string = Config.GEMINI_API_KEY || '';

/* ─── Map defaults ─── */
export const DEFAULT_CENTER: [number, number] = [28.9768, 41.0054]; // Istanbul
export const DEFAULT_ZOOM = 13;
export const MAX_WAYPOINTS = 10;

/* ─── Mock / simulator location ─── */
export const MOCK_LOCATION: {
  latitude: number;
  longitude: number;
  heading: number;
} = {
  latitude: 41.0054,
  longitude: 28.9768,
  heading: 0,
};

/* ─── Routing ─── */
export const MAPBOX_DIRECTIONS_BASE =
  'https://api.mapbox.com/directions/v5/mapbox';

export type TravelMode = 'walking' | 'cycling' | 'driving' | 'driving-traffic';

export const TRAVEL_MODES: {key: TravelMode; label: string; icon: string}[] = [
  {key: 'walking', label: 'Walk', icon: 'walk'},
  {key: 'cycling', label: 'Cycle', icon: 'bicycle'},
  {key: 'driving', label: 'Drive', icon: 'car'},
  {key: 'driving-traffic', label: 'Traffic', icon: 'speedometer'},
];

/* ─── Search ─── */
export const SEARCH_DEBOUNCE_MS = 350;
export const SEARCH_RESULT_LIMIT = 6;

/* ─── Gemini model ─── */
export const GEMINI_MODEL = 'gemini-2.0-flash';

/* ─── AI Quick actions ─── */
export const AI_QUICK_ACTIONS = [
  {key: 'restaurants', label: 'Restaurants', emoji: '🍽️'},
  {key: 'hotels', label: 'Hotels', emoji: '🏨'},
  {key: 'museums', label: 'Museums', emoji: '🏛️'},
] as const;
