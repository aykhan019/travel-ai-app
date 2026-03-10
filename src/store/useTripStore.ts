/**
 * useTripStore — manages the state of an active trip (navigation mode).
 *
 * Lifecycle:
 *   1. User taps "Start Trip" → startTrip(route, places)
 *   2. User moves along route → proximity detection triggers arriveAtStop()
 *   3. User confirms arrival  → advanceToNextLeg()
 *   4. All stops visited      → status becomes 'completed'
 *   5. User taps "End Trip"   → endTrip() resets everything
 */
import {create} from 'zustand';
import type {ComputedRoute} from '../models/Route';
import type {Place} from '../models/Location';

export type TripStatus = 'idle' | 'active' | 'arrived' | 'completed';

interface TripState {
  /* ─── Core state ─── */
  status: TripStatus;
  route: ComputedRoute | null;
  places: Place[];               // ordered stops (excluding user start)
  currentLegIndex: number;       // which leg we're navigating (0 = user→stop1)
  visitedStopIndices: number[];  // place indices that have been visited
  tripStartedAt: number | null;  // Date.now() when trip began
  tripEndedAt: number | null;

  /* ─── Actions ─── */
  startTrip: (route: ComputedRoute, places: Place[]) => void;
  arriveAtStop: () => void;           // called when user is near the next stop
  advanceToNextLeg: () => void;       // user confirms arrival, move to next
  endTrip: () => void;                // user manually ends or trip completes
  dismissArrival: () => void;         // close arrival sheet without advancing
  reset: () => void;                  // full reset back to idle

  /* ─── Derived helpers (computed in selectors) ─── */
  /** The place the user is currently heading to, or null if trip isn't active. */
  nextStop: () => Place | null;
  /** Progress as a fraction 0–1. */
  progress: () => number;
  /** Elapsed seconds since trip started. */
  elapsedSeconds: () => number;
}

const INITIAL: Pick<
  TripState,
  'status' | 'route' | 'places' | 'currentLegIndex' | 'visitedStopIndices' | 'tripStartedAt' | 'tripEndedAt'
> = {
  status: 'idle',
  route: null,
  places: [],
  currentLegIndex: 0,
  visitedStopIndices: [],
  tripStartedAt: null,
  tripEndedAt: null,
};

const useTripStore = create<TripState>((set, get) => ({
  ...INITIAL,

  startTrip: (route, places) =>
    set({
      status: 'active',
      route,
      places,
      currentLegIndex: 0,
      visitedStopIndices: [],
      tripStartedAt: Date.now(),
      tripEndedAt: null,
    }),

  arriveAtStop: () =>
    set((s) => {
      if (s.status !== 'active') return s;
      return {status: 'arrived'};
    }),

  advanceToNextLeg: () =>
    set((s) => {
      if (s.status !== 'arrived') return s;

      // The current leg takes us to place[currentLegIndex]
      // (leg 0 = user → place[0], leg 1 = place[0] → place[1], etc.)
      const visitedIdx = s.currentLegIndex;
      const newVisited = [...s.visitedStopIndices, visitedIdx];
      const nextLeg = s.currentLegIndex + 1;
      const totalLegs = s.route?.legs.length ?? 0;

      // If we've completed all legs, trip is done
      if (nextLeg >= totalLegs) {
        return {
          status: 'completed',
          visitedStopIndices: newVisited,
          currentLegIndex: nextLeg,
          tripEndedAt: Date.now(),
        };
      }

      return {
        status: 'active',
        visitedStopIndices: newVisited,
        currentLegIndex: nextLeg,
      };
    }),

  dismissArrival: () =>
    set((s) => {
      if (s.status !== 'arrived') return s;
      return {status: 'active'};
    }),

  endTrip: () =>
    set({
      ...INITIAL,
      status: 'idle',
    }),

  reset: () => set(INITIAL),

  /* ─── Derived ─── */
  nextStop: () => {
    const s = get();
    if (s.status === 'idle' || !s.places.length) return null;
    // currentLegIndex maps to the place we're heading toward
    const placeIdx = s.currentLegIndex;
    return s.places[placeIdx] ?? null;
  },

  progress: () => {
    const s = get();
    if (!s.route || s.route.legs.length === 0) return 0;
    return s.visitedStopIndices.length / s.places.length;
  },

  elapsedSeconds: () => {
    const s = get();
    if (!s.tripStartedAt) return 0;
    const end = s.tripEndedAt ?? Date.now();
    return Math.floor((end - s.tripStartedAt) / 1000);
  },
}));

export default useTripStore;
