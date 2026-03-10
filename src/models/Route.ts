/**
 * Routing models — represent a computed route between waypoints.
 */
import type {LngLat} from './Location';
import type {TravelMode} from '../config/constants';

/** A single leg between two consecutive waypoints. */
export interface RouteLeg {
  from: LngLat;
  to: LngLat;
  mode: TravelMode;
  durationSeconds: number;
  distanceMeters: number;
  geometry: {
    type: 'LineString';
    coordinates: LngLat[];
  };
}

/** A complete multi-leg route from origin through all waypoints. */
export interface ComputedRoute {
  id: string;
  mode: TravelMode;
  legs: RouteLeg[];
  totalDurationSeconds: number;
  totalDistanceMeters: number;
  createdAt: string;
  /** When set, places should be reordered to this visit order (indices into selectedPlaces). */
  optimizedPlaceIndices?: number[];
}

/** A waypoint in the user's selected stop list. */
export interface Waypoint {
  place: import('./Location').Place;
  order: number;
}
