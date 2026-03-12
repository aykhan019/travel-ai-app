/**
 * useSavedTripsStore — persists user-bookmarked trips to Supabase (saved_trips table).
 *
 * Strategy:
 *  • load()       → fetch all saved_trips rows for the current user
 *  • saveTrip()   → optimistic local update, then INSERT to Supabase
 *  • removeTrip() → optimistic local update, then DELETE from Supabase
 *  • isSaved()    → checked against local state (always fast)
 *  • clearAll()   → clear local state, then DELETE all user rows
 */
import {create} from 'zustand';
import {Alert} from 'react-native';
import {supabase} from '../lib/supabase';
import type {SavedTrip} from './useTripHistoryStore';

/* ─── camelCase ↔ snake_case mappers ─── */
function toRow(trip: SavedTrip, userId: string) {
  return {
    id:               trip.id,
    user_id:          userId,
    started_at:       trip.startedAt,
    ended_at:         trip.endedAt,
    duration_seconds: trip.durationSeconds,
    distance_meters:  trip.distanceMeters,
    mode:             trip.mode,
    places:           trip.places,
    visited_count:    trip.visitedCount,
    total_stops:      trip.totalStops,
    saved_at:         new Date().toISOString(),
  };
}

function fromRow(row: Record<string, unknown>): SavedTrip {
  return {
    id:              row.id as string,
    startedAt:       row.started_at as string,
    endedAt:         row.ended_at as string,
    durationSeconds: row.duration_seconds as number,
    distanceMeters:  row.distance_meters as number,
    mode:            row.mode as SavedTrip['mode'],
    places:          row.places as SavedTrip['places'],
    visitedCount:    row.visited_count as number,
    totalStops:      row.total_stops as number,
  };
}

async function getUserId(): Promise<string | null> {
  const {data: {session}} = await supabase.auth.getSession();
  return session?.user?.id ?? null;
}

/* ─── Store ─── */
interface SavedTripsState {
  trips: SavedTrip[];
  loaded: boolean;
  load: () => Promise<void>;
  saveTrip: (trip: SavedTrip) => void;
  removeTrip: (id: string) => void;
  isSaved: (id: string) => boolean;
  clearAll: () => void;
}

const useSavedTripsStore = create<SavedTripsState>((set, get) => ({
  trips:  [],
  loaded: false,

  load: async () => {
    try {
      const userId = await getUserId();
      if (!userId) { set({loaded: true}); return; }

      const {data, error} = await supabase
        .from('saved_trips')
        .select('*')
        .eq('user_id', userId)
        .order('saved_at', {ascending: false});

      if (error) throw error;
      set({trips: (data ?? []).map(fromRow), loaded: true});
    } catch (e) {
      console.warn('[SavedTrips] load failed:', e);
      set({loaded: true});
    }
  },

  saveTrip: (trip) => {
    // No-op if already saved
    if (get().trips.some(t => t.id === trip.id)) return;

    const updated = [trip, ...get().trips];
    set({trips: updated});

    getUserId().then(async userId => {
      if (!userId) return;
      const {error} = await supabase.from('saved_trips').insert(toRow(trip, userId));
      if (error) {
        console.error('[SavedTrips] insert failed:', error.message, error.details);
        Alert.alert('Save trip failed', error.message);
      }
    });
  },

  removeTrip: (id) => {
    set({trips: get().trips.filter(t => t.id !== id)});

    getUserId().then(async userId => {
      if (!userId) return;
      const {error} = await supabase.from('saved_trips').delete()
        .eq('id', id).eq('user_id', userId);
      if (error) console.error('[SavedTrips] delete failed:', error.message);
    });
  },

  isSaved: (id) => get().trips.some(t => t.id === id),

  clearAll: () => {
    set({trips: []});

    getUserId().then(async userId => {
      if (!userId) return;
      const {error} = await supabase.from('saved_trips').delete().eq('user_id', userId);
      if (error) console.error('[SavedTrips] clearAll failed:', error.message);
    });
  },
}));

export default useSavedTripsStore;
