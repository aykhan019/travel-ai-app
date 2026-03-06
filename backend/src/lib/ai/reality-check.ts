import type { LLMItineraryOutput } from "./routing-engine";
import type {
  ItineraryContract,
  ItineraryStop,
  RouteSegment,
  TravelMode,
} from "@/types/itinerary";

interface DirectionsLeg {
  durationMinutes: number;
  distanceMeters: number;
  geometry: {
    type: "LineString";
    coordinates: [number, number][];
  };
}

const TOLERANCE_MULTIPLIER = 2.0;

async function fetchMapboxDirections(
  from: [number, number],
  to: [number, number],
  mode: TravelMode
): Promise<DirectionsLeg> {
  const token = process.env.MAPBOX_ACCESS_TOKEN;
  if (!token) {
    throw new Error("Missing MAPBOX_ACCESS_TOKEN environment variable");
  }

  const profile = mode === "walk" ? "walking" : "driving";
  const coords = `${from[0]},${from[1]};${to[0]},${to[1]}`;
  const url =
    `https://api.mapbox.com/directions/v5/mapbox/${profile}/${coords}` +
    `?access_token=${token}` +
    `&geometries=geojson` +
    `&overview=full`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Mapbox Directions API error: ${response.status}`);
  }

  const data = await response.json();
  const route = data.routes?.[0];

  if (!route) {
    throw new Error(
      `No route found between [${from}] and [${to}] via ${profile}`
    );
  }

  return {
    durationMinutes: Math.ceil(route.duration / 60),
    distanceMeters: Math.round(route.distance),
    geometry: route.geometry,
  };
}

export interface RealityCheckResult {
  itinerary: ItineraryContract;
  warnings: string[];
}

export async function verifyAndEnrich(
  llmOutput: LLMItineraryOutput,
  city: string
): Promise<RealityCheckResult> {
  const warnings: string[] = [];

  const stops: ItineraryStop[] = llmOutput.stops.map((s) => ({
    id: s.id,
    order: s.order,
    name: s.name,
    category: s.category,
    coordinates: [s.coordinates[0], s.coordinates[1]] as [number, number],
    duration: s.duration,
    crowdLevel: s.crowdLevel,
    arrivalTime: s.arrivalTime,
    notes: s.notes,
  }));

  const routes: RouteSegment[] = [];

  for (const llmRoute of llmOutput.routes) {
    const fromStop = stops.find((s) => s.id === llmRoute.fromStopId);
    const toStop = stops.find((s) => s.id === llmRoute.toStopId);

    if (!fromStop || !toStop) {
      warnings.push(
        `Route references unknown stop ids: ${llmRoute.fromStopId} → ${llmRoute.toStopId}`
      );
      continue;
    }

    let realLeg: DirectionsLeg;
    try {
      realLeg = await fetchMapboxDirections(
        fromStop.coordinates,
        toStop.coordinates,
        llmRoute.mode
      );
    } catch (err) {
      warnings.push(
        `Could not verify route ${fromStop.name} → ${toStop.name}: ${err instanceof Error ? err.message : "unknown error"}`
      );
      routes.push({
        fromStopId: llmRoute.fromStopId,
        toStopId: llmRoute.toStopId,
        mode: llmRoute.mode,
        durationMinutes: llmRoute.durationMinutes,
        distanceMeters: llmRoute.distanceMeters,
        geometry: {
          type: "LineString",
          coordinates: [fromStop.coordinates, toStop.coordinates],
        },
      });
      continue;
    }

    if (
      llmRoute.durationMinutes >
      realLeg.durationMinutes * TOLERANCE_MULTIPLIER
    ) {
      warnings.push(
        `LLM estimated ${llmRoute.durationMinutes}min for ${fromStop.name} → ${toStop.name}, ` +
          `but Mapbox says ${realLeg.durationMinutes}min. Using Mapbox value.`
      );
    }

    if (
      realLeg.durationMinutes >
      llmRoute.durationMinutes * TOLERANCE_MULTIPLIER
    ) {
      warnings.push(
        `Travel time from ${fromStop.name} → ${toStop.name} is ${realLeg.durationMinutes}min (Mapbox), ` +
          `which is significantly longer than the LLM's ${llmRoute.durationMinutes}min estimate.`
      );
    }

    routes.push({
      fromStopId: llmRoute.fromStopId,
      toStopId: llmRoute.toStopId,
      mode: llmRoute.mode,
      durationMinutes: realLeg.durationMinutes,
      distanceMeters: realLeg.distanceMeters,
      geometry: realLeg.geometry,
    });
  }

  const totalDuration =
    stops.reduce((sum, s) => sum + s.duration, 0) +
    routes.reduce((sum, r) => sum + r.durationMinutes, 0);

  const itinerary: ItineraryContract = {
    id: `gen-${Date.now()}`,
    city,
    generatedAt: new Date().toISOString(),
    totalDuration,
    stops,
    routes,
  };

  return { itinerary, warnings };
}
