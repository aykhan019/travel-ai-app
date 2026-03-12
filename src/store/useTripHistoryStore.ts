/**
 * useTripHistoryStore — persists completed trips to Supabase (trip_history table).
 *
 * Strategy:
 *  • load()     → fetch all rows for the current user, ordered newest-first
 *  • addTrip()  → optimistic local update, then INSERT to Supabase
 *  • removeTrip → optimistic local update, then DELETE from Supabase
 *  • clearAll() → clear local state, then DELETE all user rows from Supabase
 */
import {create} from 'zustand';
import {Alert} from 'react-native';
import {supabase} from '../lib/supabase';
import type {TravelMode} from '../config/constants';

/* ─── Shared trip shape ─── */
export interface SavedTrip {
  id: string;
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
  distanceMeters: number;
  mode: TravelMode;
  places: {name: string; address: string; coordinates: [number, number]}[];
  visitedCount: number;
  totalStops: number;
}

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
    created_at:       new Date().toISOString(),
  };
}

function fromRow(row: Record<string, unknown>): SavedTrip {
  return {
    id:              row.id as string,
    startedAt:       row.started_at as string,
    endedAt:         row.ended_at as string,
    durationSeconds: row.duration_seconds as number,
    distanceMeters:  row.distance_meters as number,
    mode:            row.mode as TravelMode,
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
interface TripHistoryState {
  trips: SavedTrip[];
  loaded: boolean;
  load: () => Promise<void>;
  addTrip: (trip: SavedTrip) => void;
  removeTrip: (id: string) => void;
  clearAll: () => void;
}

const useTripHistoryStore = create<TripHistoryState>((set, get) => ({
  trips:  [],
  loaded: false,

  load: async () => {
    try {
      const userId = await getUserId();
      if (!userId) { set({loaded: true}); return; }

      const {data, error} = await supabase
        .from('trip_history')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', {ascending: false})
        .limit(50);

      if (error) throw error;
      set({trips: (data ?? []).map(fromRow), loaded: true});
    } catch (e) {
      console.warn('[TripHistory] load failed:', e);
      set({loaded: true});
    }
  },

  addTrip: (trip) => {
    // Optimistic update first so UI feels instant
    const updated = [trip, ...get().trips].slice(0, 50);
    set({trips: updated});

    // Persist in background
    getUserId().then(async userId => {
      if (!userId) {
        console.warn('[TripHistory] No user session — trip not persisted');
        return;
      }
      const row = toRow(trip, userId);
      const {error} = await supabase.from('trip_history').insert(row);
      if (error) {
        console.error('[TripHistory] insert failed:', error.message, error.details);
        Alert.alert('Trip save failed', error.message);
      }
    });
  },

  removeTrip: (id) => {
    set({trips: get().trips.filter(t => t.id !== id)});

    getUserId().then(async userId => {
      if (!userId) return;
      const {error} = await supabase.from('trip_history').delete()
        .eq('id', id).eq('user_id', userId);
      if (error) console.error('[TripHistory] delete failed:', error.message);
    });
  },

  clearAll: () => {
    set({trips: []});

    getUserId().then(async userId => {
      if (!userId) return;
      const {error} = await supabase.from('trip_history').delete().eq('user_id', userId);
      if (error) console.error('[TripHistory] clearAll failed:', error.message);
    });
  },
}));

export default useTripHistoryStore;
