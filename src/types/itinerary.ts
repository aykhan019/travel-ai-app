export type StopCategory =
  | 'landmark'
  | 'food'
  | 'shopping'
  | 'culture'
  | 'nature';

export type CrowdLevel = 'low' | 'medium' | 'high';

export type TravelMode = 'walk' | 'transit';

export interface ItineraryStop {
  id: string;
  order: number;
  name: string;
  category: StopCategory;
  coordinates: [number, number]; // [longitude, latitude]
  duration: number; // minutes at this stop
  crowdLevel: CrowdLevel;
  arrivalTime: string; // "10:30 AM"
  notes: string;
}

export interface RouteSegment {
  fromStopId: string;
  toStopId: string;
  mode: TravelMode;
  durationMinutes: number;
  distanceMeters: number;
  geometry: {
    type: 'LineString';
    coordinates: [number, number][];
  };
}

export interface ItineraryContract {
  id: string;
  city: string;
  generatedAt: string;
  totalDuration: number; // minutes
  stops: ItineraryStop[];
  routes: RouteSegment[];
}
