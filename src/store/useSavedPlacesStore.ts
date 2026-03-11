/**
 * useSavedPlacesStore — persists user-bookmarked places to AsyncStorage.
 *
 * Users can save places from the stops list (planning) or on arrival (trip).
 * Saved places can then be quickly added as stops in future trips.
 */
import {create} from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {LngLat} from '../models/Location';

const STORAGE_KEY = '@saved_places';

export interface SavedPlace {
  /** Same as Place.id — the Mapbox feature id. */
  id: string;
  name: string;
  address: string;
  coordinates: LngLat;
  /** ISO date when the place was bookmarked. */
  savedAt: string;
  /** Optional user note (e.g. "Milo recommended", "Great view"). */
  note?: string;
}

interface SavedPlacesState {
  places: SavedPlace[];
  loaded: boolean;

  /** Load from AsyncStorage — call once at app start. */
  load: () => Promise<void>;
  /** Save a place (no-op if already saved). */
  savePlace: (place: Omit<SavedPlace, 'savedAt'>) => void;
  /** Remove a saved place by id. */
  removePlace: (id: string) => void;
  /** Update the optional note on a saved place. */
  updateNote: (id: string, note: string) => void;
  /** Clear all saved places. */
  clearAll: () => void;
}

const useSavedPlacesStore = create<SavedPlacesState>((set, get) => ({
  places: [],
  loaded: false,

  load: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: SavedPlace[] = JSON.parse(raw);
        set({places: parsed, loaded: true});
      } else {
        set({loaded: true});
      }
    } catch {
      set({loaded: true});
    }
  },

  savePlace: (place) => {
    if (get().places.some((p) => p.id === place.id)) return;
    const entry: SavedPlace = {...place, savedAt: new Date().toISOString()};
    const updated = [entry, ...get().places];
    set({places: updated});
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated)).catch(() => {});
  },

  removePlace: (id) => {
    const updated = get().places.filter((p) => p.id !== id);
    set({places: updated});
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated)).catch(() => {});
  },

  updateNote: (id, note) => {
    const updated = get().places.map((p) =>
      p.id === id ? {...p, note} : p,
    );
    set({places: updated});
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated)).catch(() => {});
  },

  clearAll: () => {
    set({places: []});
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
  },
}));

export default useSavedPlacesStore;
