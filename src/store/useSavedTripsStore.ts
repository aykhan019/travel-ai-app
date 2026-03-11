/**
 * useSavedTripsStore — persists user-bookmarked trips to AsyncStorage.
 *
 * Trips saved here survive "Clear All" in the Previous Trips history.
 * Re-uses the same SavedTrip shape from useTripHistoryStore.
 */
import {create} from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {SavedTrip} from './useTripHistoryStore';

const STORAGE_KEY = '@saved_trips';

interface SavedTripsState {
  trips: SavedTrip[];
  loaded: boolean;

  /** Load saved trips from AsyncStorage (call once at app start). */
  load: () => Promise<void>;
  /** Save a trip and persist. */
  saveTrip: (trip: SavedTrip) => void;
  /** Remove a saved trip by id and persist. */
  removeTrip: (id: string) => void;
  /** Returns true if the given trip id is already saved. */
  isSaved: (id: string) => boolean;
  /** Clear all saved trips. */
  clearAll: () => void;
}

const useSavedTripsStore = create<SavedTripsState>((set, get) => ({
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

  saveTrip: (trip) => {
    // Avoid duplicates
    if (get().trips.some((t) => t.id === trip.id)) return;
    const updated = [trip, ...get().trips];
    set({trips: updated});
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated)).catch(() => {});
  },

  removeTrip: (id) => {
    const updated = get().trips.filter((t) => t.id !== id);
    set({trips: updated});
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated)).catch(() => {});
  },

  isSaved: (id) => get().trips.some((t) => t.id === id),

  clearAll: () => {
    set({trips: []});
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
  },
}));

export default useSavedTripsStore;
