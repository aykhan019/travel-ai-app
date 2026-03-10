/**
 * Hook: GPS location tracking with simulator fallback.
 * On real device → uses Mapbox UserLocation events.
 * On simulator → falls back to MOCK_LOCATION from constants.
 */
import {useCallback} from 'react';
import useMapStore from '../store/useMapStore';
import {MOCK_LOCATION} from '../config/constants';

export interface MapboxLocationEvent {
  coords: {
    longitude: number;
    latitude: number;
    heading?: number;
    speed?: number;
  };
  timestamp?: number;
}

export default function useLocation() {
  const userLocation = useMapStore((s) => s.userLocation);
  const hasRealGPS = useMapStore((s) => s.hasRealGPS);
  const setUserLocation = useMapStore((s) => s.setUserLocation);

  const onLocationUpdate = useCallback(
    (event: MapboxLocationEvent) => {
      if (!event?.coords) return;
      setUserLocation({
        longitude: event.coords.longitude,
        latitude: event.coords.latitude,
        heading: event.coords.heading ?? 0,
        speed: event.coords.speed ?? 0,
        timestamp: event.timestamp ?? Date.now(),
      });
    },
    [setUserLocation],
  );

  /** Current coordinates as [lng, lat] for Mapbox consumption. */
  const coordinates: [number, number] = [
    userLocation.longitude,
    userLocation.latitude,
  ];

  return {
    userLocation,
    hasRealGPS,
    coordinates,
    onLocationUpdate,
    mockLocation: MOCK_LOCATION,
  };
}
