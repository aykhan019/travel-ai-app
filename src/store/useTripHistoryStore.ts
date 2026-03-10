/**
 * useTripHistoryStore — persists completed trips to AsyncStorage.
 *
 * Each saved trip contains:
 *  • id, date, duration, distance
 *  • travel mode
 *  • places visited (name + coordinates)
 *  • visited stop count vs total
 *
 * Data is loaded once at app start and written after each trip ends.
 */
import {create} from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {TravelMode} from '../config/constants';

const STORAGE_KEY = '@trip_history';

/** A lightweight snapshot of a completed trip — no heavy geometry. */
export interface SavedTrip {
  id: string;
  /** ISO date when the trip started. */
  startedAt: string;
  /** ISO date when the trip ended. */
  endedAt: string;
  /** Elapsed seconds from start to end. */
  durationSeconds: number;
  /** Total route distance in meters. */
  distanceMeters: number;
  /** Transport mode used. */
  mode: TravelMode;
  /** Ordered list of stop names + coordinates. */
  places: {name: string; address: string; coordinates: [number, number]}[];
  /** How many stops were actually visited. */
  visitedCount: number;
  /** Total stops in the trip. */
  totalStops: number;
}

interface TripHistoryState {
  trips: SavedTrip[];
  loaded: boolean;

  /** Load trips from AsyncStorage (call once at app start). */
  load: () => Promise<void>;
  /** Add a completed trip and persist. */
  addTrip: (trip: SavedTrip) => void;
  /** Remove a trip by id and persist. */
  removeTrip: (id: string) => void;
  /** Clear all history. */
  clearAll: () => void;
}

const useTripHistoryStore = create<TripHistoryState>((set, get) => ({
  trips: [],
  loaded: false,

  load: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: SavedTrip[] = JSON.parse(raw);
        set({trips: parsed, loaded: true});
      } else {
        set({loaded: true});
      }
    } catch {
      set({loaded: true});
    }
  },

  addTrip: (trip) => {
    const updated = [trip, ...get().trips].slice(0, 50); // keep max 50 trips
    set({trips: updated});
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated)).catch(() => {});
  },

  removeTrip: (id) => {
    const updated = get().trips.filter((t) => t.id !== id);
    set({trips: updated});
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated)).catch(() => {});
  },

  clearAll: () => {
    set({trips: []});
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
  },
}));

export default useTripHistoryStore;
