/**
 * Core location/place models — used across search, map, routing, and persistence.
 */

/** A raw coordinate pair [longitude, latitude] (GeoJSON order). */
export type LngLat = [number, number];

/** A search suggestion returned by the geocoding service. */
export interface SearchSuggestion {
  mapboxId: string;
  name: string;
  address: string;
}

/** A fully-resolved place with coordinates. */
export interface Place {
  id: string;
  name: string;
  address: string;
  coordinates: LngLat;
}

/** User's live or mocked GPS reading. */
export interface UserLocation {
  longitude: number;
  latitude: number;
  heading: number;
  speed: number;
  timestamp: number;
}
