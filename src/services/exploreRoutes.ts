/**
 * Explore Routes service — uses Gemini to generate location-aware
 * curated route collections based on the user's current position.
 *
 * Returns themed route packs (Culture, Food, Nature, etc.) with real
 * place names, approximate coordinates, and metadata.
 */
import {GEMINI_API_KEY, GEMINI_MODEL, MAPBOX_TOKEN} from '../config/constants';
import type {LngLat} from '../models/Location';
import type {TravelMode} from '../config/constants';

/* ─── Types ─── */

export type RouteCategory =
  | 'all'
  | 'culture'
  | 'food'
  | 'nature'
  | 'nightlife'
  | 'architecture'
  | 'local';

export type RouteDifficulty = 'Easy' | 'Moderate' | 'Active';

export interface ExploreRouteStop {
  name: string;
  address: string;
  coordinates: LngLat;
}

export interface ExploreRoute {
  id: string;
  title: string;
  description: string;
  category: RouteCategory;
  difficulty: RouteDifficulty;
  mode: TravelMode;
  estimatedDuration: string;
  stopCount: number;
  stops: ExploreRouteStop[];
}

export const ROUTE_CATEGORIES: {key: RouteCategory; label: string; icon: string}[] = [
  {key: 'all', label: 'All', icon: 'apps'},
  {key: 'culture', label: 'Culture', icon: 'business'},
  {key: 'food', label: 'Food & Drink', icon: 'restaurant'},
  {key: 'nature', label: 'Nature', icon: 'leaf'},
  {key: 'nightlife', label: 'Nightlife', icon: 'moon'},
  {key: 'architecture', label: 'Architecture', icon: 'home'},
  {key: 'local', label: 'Local Gems', icon: 'diamond'},
];

const DIFFICULTY_MAP: Record<string, RouteDifficulty> = {
  easy: 'Easy',
  moderate: 'Moderate',
  active: 'Active',
};

const MODE_MAP: Record<string, TravelMode> = {
  driving: 'driving',
  walking: 'walking',
  cycling: 'cycling',
  transit: 'transit-metro',
  metro: 'transit-metro',
  bus: 'transit-bus',
};

/* ─── Reverse geocode to city name ─── */

async function reverseGeocodeCity(coords: LngLat): Promise<string> {
  try {
    const url =
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${coords[0]},${coords[1]}.json` +
      `?types=place&limit=1&access_token=${MAPBOX_TOKEN}`;
    const res = await fetch(url);
    if (!res.ok) return 'your city';
    const data: any = await res.json();
    return data.features?.[0]?.text || 'your city';
  } catch {
    return 'your city';
  }
}

/* ─── Gemini prompt ─── */

const EXPLORE_PROMPT = (city: string, lng: number, lat: number) => `
You are a local travel expert for ${city}. Generate exactly 8 curated walking/driving route collections for visitors and locals.

Each route MUST be a real, practical route with real place names that exist in ${city}.
The stops MUST have accurate approximate coordinates near [${lng}, ${lat}].

Return ONLY a JSON array (no markdown, no explanation). Each object:
{
  "title": "short catchy name (max 5 words)",
  "description": "1 sentence describing the experience",
  "category": "culture|food|nature|nightlife|architecture|local",
  "difficulty": "easy|moderate|active",
  "mode": "walking|driving|cycling|transit",
  "estimatedDuration": "e.g. 2-3 hours",
  "stops": [
    {"name": "Real Place Name", "address": "Brief address", "coordinates": [longitude, latitude]}
  ]
}

Requirements:
- Mix of categories: at least 1 culture, 1 food, 1 nature, 1 local
- 3-5 stops per route
- Coordinates must be [longitude, latitude] format, realistic for ${city}
- Include a mix of well-known landmarks and hidden gems
- Vary difficulty and modes across routes
`;

/* ─── Main fetch function ─── */

export async function fetchExploreRoutes(
  userLocation: LngLat,
): Promise<ExploreRoute[]> {
  if (!GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY not configured');
  }

  const city = await reverseGeocodeCity(userLocation);

  const body = {
    contents: [
      {
        role: 'user',
        parts: [
          {text: EXPLORE_PROMPT(city, userLocation[0], userLocation[1])},
        ],
      },
    ],
    generationConfig: {
      temperature: 0.8,
      maxOutputTokens: 4096,
      responseMimeType: 'application/json',
    },
  };

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errBody = await res.text();
    console.error('[ExploreRoutes] Gemini error body:', errBody);
    throw new Error(`Gemini request failed: ${res.status} — ${errBody}`);
  }

  const data: any = await res.json();
  const raw = data.candidates?.[0]?.content?.parts?.[0]?.text || '[]';

  try {
    const parsed: any[] = JSON.parse(raw);

    return parsed.map((r: any, i: number) => ({
      id: `explore-${Date.now()}-${i}`,
      title: r.title || `Route ${i + 1}`,
      description: r.description || '',
      category: (r.category || 'local') as RouteCategory,
      difficulty: DIFFICULTY_MAP[r.difficulty?.toLowerCase()] || 'Moderate',
      mode: MODE_MAP[r.mode?.toLowerCase()] || 'walking',
      estimatedDuration: r.estimatedDuration || '1-2 hours',
      stopCount: r.stops?.length || 0,
      stops: (r.stops || []).map((s: any) => ({
        name: s.name || 'Unknown',
        address: s.address || '',
        coordinates: [
          Number(s.coordinates?.[0]) || userLocation[0],
          Number(s.coordinates?.[1]) || userLocation[1],
        ] as LngLat,
      })),
    }));
  } catch {
    throw new Error('Failed to parse route suggestions');
  }
}
