import Config from 'react-native-config';
import type {TravelMode, RouteOption} from '../types/itinerary';
import {isOtpConfigured, fetchOtpTransitRoute} from './otp';

const MAPBOX_PROFILES: Record<string, string> = {
  walk: 'walking',
  cycle: 'cycling',
  drive: 'driving-traffic',
};

const TRANSIT_SPEED_KMH = 25;

interface CacheEntry {
  data: RouteOption;
  timestamp: number;
}

const TTL: Record<TravelMode, number> = {
  walk: 24 * 60 * 60 * 1000,
  cycle: 24 * 60 * 60 * 1000,
  drive: 15 * 60 * 1000,
  transit: 5 * 60 * 1000, // 5 min — OTP accounts for real-time schedule changes
};

const cache = new Map<string, CacheEntry>();

function cacheKey(
  from: [number, number],
  to: [number, number],
  mode: TravelMode,
): string {
  return `${from[0].toFixed(5)},${from[1].toFixed(5)}-${to[0].toFixed(5)},${to[1].toFixed(5)}-${mode}`;
}

function haversineKm(a: [number, number], b: [number, number]): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function estimateTransit(
  from: [number, number],
  to: [number, number],
): RouteOption {
  const distKm = haversineKm(from, to);
  const waitMinutes = 5;
  const travelMinutes = Math.round((distKm / TRANSIT_SPEED_KMH) * 60) + waitMinutes;
  return {
    durationMinutes: Math.max(travelMinutes, 3),
    distanceMeters: Math.round(distKm * 1000),
    geometry: {type: 'LineString', coordinates: [from, to]},
  };
}

async function fetchTransit(
  from: [number, number],
  to: [number, number],
): Promise<RouteOption> {
  if (isOtpConfigured()) {
    try {
      return await fetchOtpTransitRoute(from, to);
    } catch {
      // OTP failed — fall back to schedule-based estimate
    }
  }
  return estimateTransit(from, to);
}

async function fetchMapbox(
  from: [number, number],
  to: [number, number],
  mode: TravelMode,
): Promise<RouteOption> {
  const token = Config.MAPBOX_PUBLIC_TOKEN;
  if (!token) {
    throw new Error('Missing Mapbox token');
  }

  const profile = MAPBOX_PROFILES[mode];
  const coords = `${from[0]},${from[1]};${to[0]},${to[1]}`;
  const url =
    `https://api.mapbox.com/directions/v5/mapbox/${profile}/${coords}` +
    `?access_token=${token}` +
    `&geometries=geojson` +
    `&overview=full`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Directions API failed (${profile}): ${res.status}`);
  }

  const data: any = await res.json();
  const route = data.routes?.[0];
  if (!route) {
    throw new Error(`No ${mode} route found`);
  }

  return {
    durationMinutes: Math.round(route.duration / 60),
    distanceMeters: Math.round(route.distance),
    geometry: route.geometry,
  };
}

export async function fetchDirections(
  from: [number, number],
  to: [number, number],
  mode: TravelMode,
): Promise<RouteOption> {
  const key = cacheKey(from, to, mode);
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < TTL[mode]) {
    return cached.data;
  }

  const result =
    mode === 'transit'
      ? await fetchTransit(from, to)
      : await fetchMapbox(from, to, mode);

  cache.set(key, {data: result, timestamp: Date.now()});
  return result;
}

export function clearDirectionsCache(): void {
  cache.clear();
}
