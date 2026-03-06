import {create} from 'zustand';
import type {ItineraryContract} from '../types/itinerary';

interface ItineraryState {
  itinerary: ItineraryContract | null;
  activeStopIndex: number;
  isLoading: boolean;
  error: string | null;

  setItinerary: (data: ItineraryContract) => void;
  setActiveStop: (index: number) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearItinerary: () => void;
}

const useItineraryStore = create<ItineraryState>(set => ({
  itinerary: null,
  activeStopIndex: 0,
  isLoading: false,
  error: null,

  setItinerary: (data: ItineraryContract) =>
    set({itinerary: data, activeStopIndex: 0, error: null}),

  setActiveStop: (index: number) => set({activeStopIndex: index}),

  setLoading: (loading: boolean) => set({isLoading: loading}),

  setError: (error: string | null) => set({error}),

  clearItinerary: () =>
    set({itinerary: null, activeStopIndex: 0, error: null}),
}));

export default useItineraryStore;
