import {useCallback, useState} from 'react';
import {Platform, PermissionsAndroid} from 'react-native';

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

// Dev/simulator fallback: Sultanahmet, Fatih, Istanbul
const INITIAL_LOCATION: LocationData = {
  longitude: 28.9768,
  latitude: 41.0054,
  heading: 0,
  speed: 0,
  timestamp: Date.now(),
};

interface UseLocationResult {
  location: LocationData;
  hasRealGPS: boolean;
  onLocationUpdate: (loc: MapboxLocation) => void;
  requestPermission: () => Promise<boolean>;
}

async function requestLocationPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: 'Location Permission',
          message:
            'TravelAI needs your location to show where you are on the map and guide you through your itinerary.',
          buttonPositive: 'Allow',
          buttonNegative: 'Deny',
        },
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch {
      return false;
    }
  }
  // iOS: the system dialog is triggered by the Mapbox UserLocation component
  return true;
}

export default function useLocation(): UseLocationResult {
  const [location, setLocation] = useState<LocationData>(INITIAL_LOCATION);
  const [hasRealGPS, setHasRealGPS] = useState(false);

  const requestPermission = useCallback(async (): Promise<boolean> => {
    return requestLocationPermission();
  }, []);

  const onLocationUpdate = useCallback((loc: MapboxLocation) => {
    if (!loc?.coords) {
      return;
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

  return {location, hasRealGPS, onLocationUpdate, requestPermission};
}
