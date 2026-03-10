/**
 * Map ViewModel — manages selected places, route state, user location.
 */
import {create} from 'zustand';
import type {Place, UserLocation, LngLat} from '../models/Location';
import type {ComputedRoute} from '../models/Route';
import type {TravelMode} from '../config/constants';
import {MOCK_LOCATION, MAX_WAYPOINTS} from '../config/constants';

interface MapState {
  /* ─── User location ─── */
  userLocation: UserLocation;
  hasRealGPS: boolean;
  setUserLocation: (loc: UserLocation) => void;

  /* ─── Selected places / waypoints ─── */
  selectedPlaces: Place[];
  addPlace: (place: Place) => void;
  removePlace: (id: string) => void;
  reorderPlaces: (places: Place[], opts?: {keepRoute?: boolean}) => void;
  clearPlaces: () => void;

  /* ─── Route ─── */
  route: ComputedRoute | null;
  travelMode: TravelMode;
  isRouting: boolean;
  routeError: string | null;
  setRoute: (route: ComputedRoute | null) => void;
  /**
   * Atomically switch mode + displayed route in a single render.
   * Pass null for route when no cache entry exists yet.
   */
  switchModeAndRoute: (mode: TravelMode, route: ComputedRoute | null) => void;
  setTravelMode: (mode: TravelMode) => void;
  setRouting: (v: boolean) => void;
  setRouteError: (err: string | null) => void;

  /* ─── UI ─── */
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  miloVisible: boolean;
  setMiloVisible: (v: boolean) => void;
}

const useMapStore = create<MapState>((set) => ({
  /* ─── User location ─── */
  userLocation: {
    longitude: MOCK_LOCATION.longitude,
    latitude: MOCK_LOCATION.latitude,
    heading: 0,
    speed: 0,
    timestamp: Date.now(),
  },
  hasRealGPS: false,
  setUserLocation: (loc) => set({userLocation: loc, hasRealGPS: true}),

  /* ─── Selected places ─── */
  selectedPlaces: [],
  addPlace: (place) =>
    set((s) => {
      if (s.selectedPlaces.length >= MAX_WAYPOINTS) return s;
      if (s.selectedPlaces.some((p) => p.id === place.id)) return s;
      return {selectedPlaces: [...s.selectedPlaces, place], route: null};
    }),
  removePlace: (id) =>
    set((s) => ({
      selectedPlaces: s.selectedPlaces.filter((p) => p.id !== id),
      route: null,
    })),
  reorderPlaces: (places, opts) =>
    set((s) => ({
      selectedPlaces: places,
      route: opts?.keepRoute ? s.route : null,
    })),
  clearPlaces: () => set({selectedPlaces: [], route: null}),

  /* ─── Route ─── */
  route: null,
  travelMode: 'driving',
  isRouting: false,
  routeError: null,
  setRoute: (route) => set({route, isRouting: false, routeError: null}),
  // Single atomic update: mode + route together → zero-flash transition.
  switchModeAndRoute: (mode, route) =>
    set({travelMode: mode, route, routeError: null, isRouting: false}),
  // Simple mode-only update (used before any route has been generated).
  setTravelMode: (mode) => set({travelMode: mode, routeError: null}),
  setRouting: (v) => set({isRouting: v}),
  setRouteError: (err) => set({routeError: err, isRouting: false}),

  /* ─── UI ─── */
  searchQuery: '',
  setSearchQuery: (q) => set({searchQuery: q}),
  miloVisible: false,
  setMiloVisible: (v) => set({miloVisible: v}),
}));

export default useMapStore;
