/**
 * Routing service — Mapbox Directions API + Optimization API.
 *
 * • 2 waypoints  → Directions API (steps=true for accurate geometry).
 * • 3+ waypoints → Optimization API (TSP, steps=true so leg geometry is real).
 *
 * Transit modes (metro / bus) fall back to the closest road profile because
 * Mapbox does not expose a public-transit routing endpoint.
 */
import {
  MAPBOX_TOKEN,
  MAPBOX_DIRECTIONS_BASE,
  MAPBOX_OPTIMIZATION_BASE,
} from '../config/constants';
import type {TravelMode} from '../config/constants';
import type {LngLat} from '../models/Location';
import type {RouteLeg, ComputedRoute} from '../models/Route';

/* ─────────────────────────────────────────────────────────────────
   Profile mapping
───────────────────────────────────────────────────────────────── */

function getProfile(mode: TravelMode): 'driving' | 'walking' | 'cycling' {
  switch (mode) {
    case 'walking':       return 'walking';
    case 'cycling':       return 'cycling';
    case 'transit-metro': return 'walking';
    case 'transit-bus':   return 'driving';
    case 'driving':
    default:              return 'driving';
  }
}

function coordString(coords: LngLat[]): string {
  return coords.map(c => `${c[0]},${c[1]}`).join(';');
}

/**
 * Fetch a route through all waypoints.
 * `waypoints` must include the user's current location as the first element.
 */
export async function fetchRoute(
  waypoints: LngLat[],
  mode: TravelMode = 'driving',
): Promise<ComputedRoute> {
  if (waypoints.length < 2) {
    throw new Error('At least 2 waypoints required');
  }

  const profile = getProfile(mode);

  if (waypoints.length >= 3) {
    return fetchOptimizedRoute(waypoints, mode, profile);
  }
  return fetchDirectionsRoute(waypoints, mode, profile);
}

/* ─────────────────────────────────────────────────────────────────
   Mapbox Optimization API  (3+ waypoints, TSP order)
───────────────────────────────────────────────────────────────── */
async function fetchOptimizedRoute(
  waypoints: LngLat[],
  mode: TravelMode,
  profile: 'driving' | 'walking' | 'cycling',
): Promise<ComputedRoute> {
  const url =
    `${MAPBOX_OPTIMIZATION_BASE}/${profile}/${coordString(waypoints)}` +
    `?access_token=${MAPBOX_TOKEN}` +
    `&geometries=geojson` +
    `&overview=full` +
    `&steps=true` +
    `&source=first` +
    `&destination=last` +
    `&roundtrip=false`;

  const res = await fetch(url);
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Optimization failed: ${res.status}${body ? ` — ${body}` : ''}`);
  }

  const data: any = await res.json();
  if (data.code && data.code !== 'Ok') {
    throw new Error(data.message || data.code || 'Optimization API error');
  }

  const trip = data.trips?.[0];
  if (!trip) throw new Error('No route found');

  const apiWaypoints: any[] = data.waypoints ?? [];
  const byVisitOrder = [...apiWaypoints].sort(
    (a, b) => a.waypoint_index - b.waypoint_index,
  );
  const orderedCoords: LngLat[] = byVisitOrder.map((w: any) => w.location);

  const optimizedPlaceIndices: number[] = apiWaypoints
    .map((w: any, origIdx: number) => ({origIdx, visitOrder: w.waypoint_index}))
    .sort((a, b) => a.visitOrder - b.visitOrder)
    .map((x) => x.origIdx);

  const fullCoords: LngLat[] = trip.geometry?.coordinates ?? [];

  const legs: RouteLeg[] = trip.legs.map((leg: any, i: number) => {
    let legCoords: LngLat[];
    if (Array.isArray(leg.steps) && leg.steps.length > 0) {
      legCoords = leg.steps.flatMap((s: any) => s.geometry?.coordinates ?? []);
    } else {
      legCoords = splitFullGeometry(fullCoords, i, trip.legs.length);
    }

    return {
      from: orderedCoords[i],
      to: orderedCoords[i + 1],
      mode,
      durationSeconds: leg.duration,
      distanceMeters: leg.distance,
      geometry: {type: 'LineString' as const, coordinates: legCoords},
    };
  });

  return {
    id: `route-${Date.now()}`,
    mode,
    legs,
    totalDurationSeconds: trip.duration,
    totalDistanceMeters: trip.distance,
    createdAt: new Date().toISOString(),
    optimizedPlaceIndices,
  };
}

/* ─────────────────────────────────────────────────────────────────
   Mapbox Directions API  (2 waypoints, fixed order)
───────────────────────────────────────────────────────────────── */
async function fetchDirectionsRoute(
  waypoints: LngLat[],
  mode: TravelMode,
  profile: 'driving' | 'walking' | 'cycling',
): Promise<ComputedRoute> {
  const url =
    `${MAPBOX_DIRECTIONS_BASE}/${profile}/${coordString(waypoints)}` +
    `?access_token=${MAPBOX_TOKEN}` +
    `&geometries=geojson` +
    `&overview=full` +
    `&steps=true` +
    `&alternatives=false`;

  const res = await fetch(url);
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Directions failed: ${res.status}${body ? ` — ${body}` : ''}`);
  }

  const data: any = await res.json();
  if (data.code && data.code !== 'Ok') {
    throw new Error(data.message || data.code || 'Directions API error');
  }

  const route = data.routes?.[0];
  if (!route) throw new Error('No route found');

  const fullCoords: LngLat[] = route.geometry?.coordinates ?? [];

  const legs: RouteLeg[] = route.legs.map((leg: any, i: number) => {
    let legCoords: LngLat[];
    if (Array.isArray(leg.steps) && leg.steps.length > 0) {
      legCoords = leg.steps.flatMap((s: any) => s.geometry?.coordinates ?? []);
    } else {
      legCoords = splitFullGeometry(fullCoords, i, route.legs.length);
    }

    return {
      from: waypoints[i],
      to: waypoints[i + 1],
      mode,
      durationSeconds: leg.duration,
      distanceMeters: leg.distance,
      geometry: {type: 'LineString' as const, coordinates: legCoords},
    };
  });

  return {
    id: `route-${Date.now()}`,
    mode,
    legs,
    totalDurationSeconds: route.duration,
    totalDistanceMeters: route.distance,
    createdAt: new Date().toISOString(),
  };
}

/* ─────────────────────────────────────────────────────────────────
   Helpers
───────────────────────────────────────────────────────────────── */

function splitFullGeometry(
  fullCoords: LngLat[],
  legIndex: number,
  totalLegs: number,
): LngLat[] {
  const chunkSize = Math.max(1, Math.floor(fullCoords.length / totalLegs));
  const start = legIndex * chunkSize;
  const end =
    legIndex === totalLegs - 1 ? fullCoords.length : start + chunkSize + 1;
  return fullCoords.slice(start, Math.min(end, fullCoords.length));
}

/** Format seconds → "12 min" or "1h 30min". */
export function formatDuration(seconds: number): string {
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}min` : `${h}h`;
}

/** Format meters → "350 m" / "2.1 km" or "0.2 mi" depending on unit. */
export function formatDistance(meters: number, unit: 'km' | 'mi' = 'km'): string {
  if (unit === 'mi') {
    const miles = meters / 1609.344;
    if (miles < 0.1) return `${Math.round(meters * 3.28084)} ft`;
    return `${miles.toFixed(1)} mi`;
  }
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}
