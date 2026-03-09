import {create} from 'zustand';

export interface NavPoint {
  name: string;
  coordinates: [number, number]; // [lng, lat]
}

export type NavTransportMode = 'walking' | 'driving' | 'transit';

export interface NavLeg {
  geometry: {type: 'LineString'; coordinates: [number, number][]};
  durationMinutes: number;
  distanceMeters: number;
}

interface NavState {
  navState: 'idle' | 'selecting_route' | 'navigating';
  destination: NavPoint | null;
  waypoint: NavPoint | null;
  transportMode: NavTransportMode;
  routeWaypoints: [number, number][];
  legs: NavLeg[];
  estimatedDurations: Record<NavTransportMode, number | null>;
  isLoadingRoute: boolean;
  hungrySheetVisible: boolean;

  startRouteSelection: (destination: NavPoint) => void;
  selectMode: (mode: NavTransportMode) => void;
  startNavigation: () => void;
  insertWaypoint: (
    waypoint: NavPoint,
    userLocation: [number, number],
  ) => void;
  swapWaypoint: (
    waypoint: NavPoint,
    userLocation: [number, number],
  ) => void;
  showHungrySheet: () => void;
  hideHungrySheet: () => void;
  stopNavigation: () => void;
  setLegs: (legs: NavLeg[]) => void;
  setEstimatedDurations: (d: Record<NavTransportMode, number | null>) => void;
  setLoading: (v: boolean) => void;
}

function buildWaypoints(
  userLocation: [number, number] | undefined,
  waypoint: NavPoint | null,
  destination: NavPoint | null,
): [number, number][] {
  const pts: [number, number][] = [];
  if (userLocation) {
    pts.push(userLocation);
  }
  if (waypoint) {
    pts.push(waypoint.coordinates);
  }
  if (destination) {
    pts.push(destination.coordinates);
  }
  return pts;
}

const useNavStore = create<NavState>(set => ({
  navState: 'idle',
  destination: null,
  waypoint: null,
  transportMode: 'walking',
  routeWaypoints: [],
  legs: [],
  estimatedDurations: {walking: null, driving: null, transit: null},
  isLoadingRoute: false,
  hungrySheetVisible: false,

  startRouteSelection: destination =>
    set({
      navState: 'selecting_route',
      destination,
      waypoint: null,
      transportMode: 'walking',
      routeWaypoints: [],
      legs: [],
      hungrySheetVisible: false,
      estimatedDurations: {walking: null, driving: null, transit: null},
    }),

  selectMode: mode => set({transportMode: mode}),

  startNavigation: () => set({navState: 'navigating'}),

  insertWaypoint: (waypoint, userLocation) =>
    set(state => ({
      waypoint,
      routeWaypoints: buildWaypoints(userLocation, waypoint, state.destination),
      legs: [], // clear legs so effect refetches
    })),

  swapWaypoint: (waypoint, userLocation) =>
    set(state => ({
      waypoint,
      routeWaypoints: buildWaypoints(userLocation, waypoint, state.destination),
      legs: [], // clear legs so effect refetches
    })),

  showHungrySheet: () => set({hungrySheetVisible: true}),
  hideHungrySheet: () => set({hungrySheetVisible: false}),

  stopNavigation: () =>
    set({
      navState: 'idle',
      destination: null,
      waypoint: null,
      routeWaypoints: [],
      legs: [],
      isLoadingRoute: false,
      hungrySheetVisible: false,
      estimatedDurations: {walking: null, driving: null, transit: null},
    }),

  setLegs: legs => set({legs}),
  setEstimatedDurations: estimatedDurations => set({estimatedDurations}),
  setLoading: isLoadingRoute => set({isLoadingRoute}),
}));

export default useNavStore;
