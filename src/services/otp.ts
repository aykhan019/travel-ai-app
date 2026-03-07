import Config from 'react-native-config';
import type {RouteOption} from '../types/itinerary';

function getOtpBaseUrl(): string | null {
  return Config.OTP_BASE_URL || null;
}

export function isOtpConfigured(): boolean {
  return !!getOtpBaseUrl();
}

/**
 * Decode Google-style encoded polyline into [lng, lat] coordinate pairs.
 * OTP returns leg geometries in this format.
 */
function decodePolyline(encoded: string): [number, number][] {
  const coords: [number, number][] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte: number;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;

    shift = 0;
    result = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    lng += result & 1 ? ~(result >> 1) : result >> 1;

    coords.push([lng / 1e5, lat / 1e5]);
  }

  return coords;
}

interface OtpLeg {
  mode: string;
  duration: number; // seconds
  distance: number; // meters
  legGeometry: {
    points: string; // encoded polyline
    length: number;
  };
}

interface OtpItinerary {
  duration: number; // seconds
  legs: OtpLeg[];
}

interface OtpPlanResponse {
  plan?: {
    itineraries: OtpItinerary[];
  };
  error?: {
    id: number;
    msg: string;
  };
}

export async function fetchOtpTransitRoute(
  from: [number, number], // [lng, lat]
  to: [number, number],
): Promise<RouteOption> {
  const baseUrl = getOtpBaseUrl();
  if (!baseUrl) {
    throw new Error('OTP_BASE_URL is not configured');
  }

  const now = new Date();
  const date = `${now.getMonth() + 1}-${now.getDate()}-${now.getFullYear()}`;
  const time = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;

  const fromPlace = `${from[1]},${from[0]}`;
  const toPlace = `${to[1]},${to[0]}`;

  const url =
    `${baseUrl}/otp/routers/default/plan` +
    `?fromPlace=${fromPlace}` +
    `&toPlace=${toPlace}` +
    `&date=${date}` +
    `&time=${time}` +
    `&mode=TRANSIT,WALK` +
    `&arriveBy=false` +
    `&maxWalkDistance=1500` +
    `&numItineraries=1`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch(url, {signal: controller.signal as any});
    if (!res.ok) {
      throw new Error(`OTP request failed: ${res.status}`);
    }

    const data: OtpPlanResponse = await res.json();

    if (data.error) {
      throw new Error(`OTP error: ${data.error.msg}`);
    }

    const itinerary = data.plan?.itineraries?.[0];
    if (!itinerary || itinerary.legs.length === 0) {
      throw new Error('No transit itinerary found');
    }

    let totalDistance = 0;
    const allCoords: [number, number][] = [];

    for (const leg of itinerary.legs) {
      totalDistance += leg.distance;
      const legCoords = decodePolyline(leg.legGeometry.points);
      if (allCoords.length > 0 && legCoords.length > 0) {
        const lastExisting = allCoords[allCoords.length - 1];
        const firstNew = legCoords[0];
        if (
          lastExisting[0] === firstNew[0] &&
          lastExisting[1] === firstNew[1]
        ) {
          legCoords.shift();
        }
      }
      allCoords.push(...legCoords);
    }

    return {
      durationMinutes: Math.round(itinerary.duration / 60),
      distanceMeters: Math.round(totalDistance),
      geometry: {
        type: 'LineString',
        coordinates: allCoords,
      },
    };
  } finally {
    clearTimeout(timer);
  }
}
