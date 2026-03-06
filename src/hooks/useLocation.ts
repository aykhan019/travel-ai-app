import {useCallback, useState} from 'react';

export interface MapboxLocation {
  coords: {
    longitude: number;
    latitude: number;
    heading?: number;
    speed?: number;
    altitude?: number;
    accuracy?: number;
  };
  timestamp?: number;
}

export interface LocationData {
  longitude: number;
  latitude: number;
  heading: number;
  speed: number;
  timestamp: number;
}

interface UseLocationResult {
  location: LocationData | null;
  onLocationUpdate: (loc: MapboxLocation) => void;
}

export default function useLocation(): UseLocationResult {
  const [location, setLocation] = useState<LocationData | null>(null);

  const onLocationUpdate = useCallback((loc: MapboxLocation) => {
    if (!loc?.coords) {
      return;
    }
    setLocation({
      longitude: loc.coords.longitude,
      latitude: loc.coords.latitude,
      heading: loc.coords.heading ?? 0,
      speed: loc.coords.speed ?? 0,
      timestamp: loc.timestamp ?? Date.now(),
    });
  }, []);

  return {location, onLocationUpdate};
}
