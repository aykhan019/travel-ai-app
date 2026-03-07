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

// Eiffel Tower, Paris — used when GPS is unavailable (e.g. Simulator)
const DEV_FALLBACK: LocationData = {
  longitude: 2.2945,
  latitude: 48.8584,
  heading: 0,
  speed: 0,
  timestamp: Date.now(),
};

const PARIS_CENTER = {lat: 48.8566, lng: 2.3522};
const MAX_DEV_RADIUS_KM = 50;

function distanceFromParis(lat: number, lng: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat - PARIS_CENTER.lat);
  const dLng = toRad(lng - PARIS_CENTER.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(PARIS_CENTER.lat)) *
      Math.cos(toRad(lat)) *
      Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

interface UseLocationResult {
  location: LocationData;
  hasRealGPS: boolean;
  onLocationUpdate: (loc: MapboxLocation) => void;
}

export default function useLocation(): UseLocationResult {
  const [location, setLocation] = useState<LocationData>(DEV_FALLBACK);
  const [hasRealGPS, setHasRealGPS] = useState(false);

  const onLocationUpdate = useCallback((loc: MapboxLocation) => {
    if (!loc?.coords) {
      return;
    }

    // In dev, ignore GPS if it's far from Paris (e.g. Simulator defaults to Cupertino)
    if (__DEV__) {
      const km = distanceFromParis(loc.coords.latitude, loc.coords.longitude);
      if (km > MAX_DEV_RADIUS_KM) {
        return;
      }
    }

    setHasRealGPS(true);
    setLocation({
      longitude: loc.coords.longitude,
      latitude: loc.coords.latitude,
      heading: loc.coords.heading ?? 0,
      speed: loc.coords.speed ?? 0,
      timestamp: loc.timestamp ?? Date.now(),
    });
  }, []);

  return {location, hasRealGPS, onLocationUpdate};
}
