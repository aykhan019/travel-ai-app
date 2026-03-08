import type {SelectedPlace} from '../types/places';
import type {
  ItineraryContract,
  ItineraryStop,
  RouteSegment,
  StopCategory,
} from '../types/itinerary';
import {fetchDirections} from './directions';
import {estimateCrowdLevel} from './crowdedness';

const CATEGORIES: StopCategory[] = [
  'landmark',
  'culture',
  'food',
  'shopping',
  'nature',
];

const STAY_DURATIONS: Record<StopCategory, number> = {
  landmark: 45,
  culture: 60,
  food: 40,
  shopping: 30,
  nature: 35,
};

function formatTime(totalMinutes: number): string {
  const wrapped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hours = Math.floor(wrapped / 60);
  const minutes = wrapped % 60;
  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHour = hours > 12 ? hours - 12 : hours === 0 ? 12 : hours;
  return `${displayHour}:${minutes.toString().padStart(2, '0')} ${period}`;
}

function assignCategory(index: number): StopCategory {
  return CATEGORIES[index % CATEGORIES.length];
}

function haversineDistance(a: [number, number], b: [number, number]): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const lat1 = toRad(a[1]);
  const lat2 = toRad(b[1]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export interface GenerateResult {
  itinerary: ItineraryContract;
  warnings: string[];
}

export async function generateLocalItinerary(
  places: SelectedPlace[],
  userCoordinates?: [number, number],
  city = 'My Itinerary',
): Promise<GenerateResult> {
  if (places.length < 1) {
    throw new Error('At least 1 place is required');
  }
  if (places.length === 1 && !userCoordinates) {
    throw new Error('Current location is needed to route to a single destination');
  }

  const warnings: string[] = [];
  const now = new Date();
  let currentMinutes = now.getHours() * 60 + now.getMinutes();

  const stops: ItineraryStop[] = [];
  const routes: RouteSegment[] = [];
  let totalDuration = 0;
  let initialRoute: RouteSegment | undefined;

  if (userCoordinates) {
    const firstPlace = places[0];
    const distKm = haversineDistance(userCoordinates, firstPlace.coordinates);
    if (distKm > 0.05) {
      try {
        const walkToStart = await fetchDirections(
          userCoordinates,
          firstPlace.coordinates,
          'walk',
        );
        initialRoute = {
          fromStopId: 'user-location',
          toStopId: firstPlace.id,
          mode: 'walk',
          durationMinutes: walkToStart.durationMinutes,
          distanceMeters: walkToStart.distanceMeters,
          geometry: walkToStart.geometry,
          alternatives: {walk: walkToStart},
        };
      } catch {
        const walkMinutes = Math.max(1, Math.round((distKm / 5) * 60));
        const fallback = {
          durationMinutes: walkMinutes,
          distanceMeters: Math.round(distKm * 1000),
          geometry: {
            type: 'LineString' as const,
            coordinates: [userCoordinates, firstPlace.coordinates] as [number, number][],
          },
        };
        initialRoute = {
          fromStopId: 'user-location',
          toStopId: firstPlace.id,
          mode: 'walk',
          ...fallback,
          alternatives: {walk: fallback},
        };
      }
      totalDuration += initialRoute.durationMinutes;
      currentMinutes += initialRoute.durationMinutes;
    }
  }

  for (let i = 0; i < places.length; i++) {
    const place = places[i];
    const category = assignCategory(i);
    const stayMinutes = STAY_DURATIONS[category];
    const arrivalDate = new Date(now);
    arrivalDate.setHours(0, currentMinutes, 0, 0);
    const crowd = estimateCrowdLevel(category, arrivalDate);

    stops.push({
      id: place.id,
      order: i + 1,
      name: place.name,
      category,
      coordinates: place.coordinates,
      duration: stayMinutes,
      crowdLevel: crowd.level,
      arrivalTime: formatTime(currentMinutes),
      notes: place.address,
    });

    totalDuration += stayMinutes;
    currentMinutes += stayMinutes;

    if (i < places.length - 1) {
      try {
        const walkRoute = await fetchDirections(
          place.coordinates,
          places[i + 1].coordinates,
          'walk',
        );

        routes.push({
          fromStopId: place.id,
          toStopId: places[i + 1].id,
          mode: 'walk',
          durationMinutes: walkRoute.durationMinutes,
          distanceMeters: walkRoute.distanceMeters,
          geometry: walkRoute.geometry,
          alternatives: {walk: walkRoute},
        });

        totalDuration += walkRoute.durationMinutes;
        currentMinutes += walkRoute.durationMinutes;
      } catch {
        warnings.push(
          `Could not fetch route from "${place.name}" to "${places[i + 1].name}". Using estimate.`,
        );

        const from = place.coordinates;
        const to = places[i + 1].coordinates;
        const distKm = haversineDistance(from, to);
        const walkMinutes = Math.round((distKm / 5) * 60);
        const fallback = {
          durationMinutes: walkMinutes,
          distanceMeters: Math.round(distKm * 1000),
          geometry: {
            type: 'LineString' as const,
            coordinates: [from, to] as [number, number][],
          },
        };

        routes.push({
          fromStopId: place.id,
          toStopId: places[i + 1].id,
          mode: 'walk',
          ...fallback,
          alternatives: {walk: fallback},
        });

        totalDuration += walkMinutes;
        currentMinutes += walkMinutes;
      }
    }
  }

  const itinerary: ItineraryContract = {
    id: `local-${Date.now()}`,
    city,
    generatedAt: new Date().toISOString(),
    totalDuration,
    stops,
    routes,
    userLocation: userCoordinates,
    initialRoute,
  };

  return {itinerary, warnings};
}
