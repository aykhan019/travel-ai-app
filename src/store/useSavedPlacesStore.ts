/**
 * useSavedPlacesStore — persists user-bookmarked places to Supabase (saved_places table).
 *
 * Strategy:
 *  • load()        → fetch all saved_places rows for the current user
 *  • savePlace()   → optimistic local update, then INSERT to Supabase
 *  • removePlace() → optimistic local update, then DELETE from Supabase
 *  • updateNote()  → optimistic local update, then UPDATE in Supabase
 *  • clearAll()    → clear local state, then DELETE all user rows
 */
import {create} from 'zustand';
import {Alert} from 'react-native';
import {supabase} from '../lib/supabase';
import type {LngLat} from '../models/Location';

export interface SavedPlace {
  id: string;
  name: string;
  address: string;
  coordinates: LngLat;
  savedAt: string;
  note?: string;
}

/* ─── camelCase ↔ snake_case mappers ─── */
function toRow(place: SavedPlace, userId: string) {
  return {
    id:          place.id,
    user_id:     userId,
    name:        place.name,
    address:     place.address,
    coordinates: place.coordinates,
    note:        place.note ?? null,
    saved_at:    place.savedAt,
  };
}

function fromRow(row: Record<string, unknown>): SavedPlace {
  return {
    id:          row.id as string,
    name:        row.name as string,
    address:     row.address as string,
    coordinates: row.coordinates as LngLat,
    savedAt:     row.saved_at as string,
    note:        (row.note as string | null) ?? undefined,
  };
}

async function getUserId(): Promise<string | null> {
  const {data: {session}} = await supabase.auth.getSession();
  return session?.user?.id ?? null;
}

/* ─── Store ─── */
interface SavedPlacesState {
  places: SavedPlace[];
  loaded: boolean;
  load: () => Promise<void>;
  savePlace: (place: Omit<SavedPlace, 'savedAt'>) => void;
  removePlace: (id: string) => void;
  updateNote: (id: string, note: string) => void;
  clearAll: () => void;
}

const useSavedPlacesStore = create<SavedPlacesState>((set, get) => ({
  places: [],
  loaded: false,

  load: async () => {
    try {
      const userId = await getUserId();
      if (!userId) { set({loaded: true}); return; }

      const {data, error} = await supabase
        .from('saved_places')
        .select('*')
        .eq('user_id', userId)
        .order('saved_at', {ascending: false});

      if (error) throw error;
      set({places: (data ?? []).map(fromRow), loaded: true});
    } catch (e) {
      console.warn('[SavedPlaces] load failed:', e);
      set({loaded: true});
    }
  },

  savePlace: (place) => {
    if (get().places.some(p => p.id === place.id)) return;

    const entry: SavedPlace = {...place, savedAt: new Date().toISOString()};
    set({places: [entry, ...get().places]});

    getUserId().then(async userId => {
      if (!userId) return;
      const {error} = await supabase.from('saved_places').insert(toRow(entry, userId));
      if (error) {
        console.error('[SavedPlaces] insert failed:', error.message, error.details);
        Alert.alert('Save place failed', error.message);
      }
    });
  },

  removePlace: (id) => {
    set({places: get().places.filter(p => p.id !== id)});

    getUserId().then(async userId => {
      if (!userId) return;
      const {error} = await supabase.from('saved_places').delete()
        .eq('id', id).eq('user_id', userId);
      if (error) console.error('[SavedPlaces] delete failed:', error.message);
    });
  },

  updateNote: (id, note) => {
    set({
      places: get().places.map(p => p.id === id ? {...p, note} : p),
    });

    getUserId().then(async userId => {
      if (!userId) return;
      const {error} = await supabase.from('saved_places').update({note})
        .eq('id', id).eq('user_id', userId);
      if (error) console.error('[SavedPlaces] updateNote failed:', error.message);
    });
  },

  clearAll: () => {
    set({places: []});

    getUserId().then(async userId => {
      if (!userId) return;
      const {error} = await supabase.from('saved_places').delete().eq('user_id', userId);
      if (error) console.error('[SavedPlaces] clearAll failed:', error.message);
    });
  },
}));

export default useSavedPlacesStore;
