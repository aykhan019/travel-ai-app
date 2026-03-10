/**
 * Routing service — Mapbox Directions API.
 * Supports multi-waypoint routes across all travel modes.
 */
import {MAPBOX_TOKEN, MAPBOX_DIRECTIONS_BASE} from '../config/constants';
import type {TravelMode} from '../config/constants';
import type {LngLat} from '../models/Location';
import type {RouteLeg, ComputedRoute} from '../models/Route';

function coordString(coords: LngLat[]): string {
  return coords.map(c => `${c[0]},${c[1]}`).join(';');
}

/**
 * Fetch a multi-waypoint route from Mapbox Directions.
 * `waypoints` must include the origin as the first element.
 */
export async function fetchRoute(
  waypoints: LngLat[],
  mode: TravelMode = 'walking',
): Promise<ComputedRoute> {
  if (waypoints.length < 2) {
    throw new Error('At least 2 waypoints required');
  }

  const url =
    `${MAPBOX_DIRECTIONS_BASE}/${mode}/${coordString(waypoints)}` +
    `?access_token=${MAPBOX_TOKEN}` +
    `&geometries=geojson` +
    `&overview=full` +
    `&steps=false` +
    `&alternatives=false`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Directions failed: ${res.status}`);

  const data: any = await res.json();
  const route = data.routes?.[0];
  if (!route) throw new Error('No route found');

  const legs: RouteLeg[] = route.legs.map((leg: any, i: number) => ({
    from: waypoints[i],
    to: waypoints[i + 1],
    mode,
    durationSeconds: leg.duration,
    distanceMeters: leg.distance,
    geometry: {
      type: 'LineString' as const,
      coordinates: leg.steps?.length
        ? leg.steps.flatMap((s: any) => s.geometry.coordinates)
        : extractLegCoords(route.geometry.coordinates, i, route.legs.length),
    },
  }));

  return {
    id: `route-${Date.now()}`,
    mode,
    legs,
    totalDurationSeconds: route.duration,
    totalDistanceMeters: route.distance,
    createdAt: new Date().toISOString(),
  };
}

/**
 * When steps aren't available, split the full geometry evenly across legs.
 */
function extractLegCoords(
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

/** Format meters → "350 m" or "2.1 km". */
export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}
