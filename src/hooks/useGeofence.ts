import {useCallback, useEffect, useRef, useState} from 'react';
import {Platform, Vibration} from 'react-native';
import {haversineDistance} from '../utils/mapHelpers';
import type {LocationData} from './useLocation';
import type {ItineraryStop} from '../types/itinerary';

const DEFAULT_RADIUS_M = 50;

interface UseGeofenceOptions {
  stops: ItineraryStop[];
  location: LocationData | null;
  radiusMeters?: number;
  onStopReached?: (stop: ItineraryStop) => void;
  onStopLeft?: (stop: ItineraryStop) => void;
}

interface UseGeofenceResult {
  currentStopId: string | null;
  visitedStopIds: Set<string>;
  nearestStop: ItineraryStop | null;
  distanceToNearest: number | null;
}

export default function useGeofence({
  stops,
  location,
  radiusMeters = DEFAULT_RADIUS_M,
  onStopReached,
  onStopLeft,
}: UseGeofenceOptions): UseGeofenceResult {
  const [currentStopId, setCurrentStopId] = useState<string | null>(null);
  const [visitedStopIds, setVisitedStopIds] = useState<Set<string>>(new Set());
  const [nearestStop, setNearestStop] = useState<ItineraryStop | null>(null);
  const [distanceToNearest, setDistanceToNearest] = useState<number | null>(
    null,
  );

  const prevStopIdRef = useRef<string | null>(null);

  const checkProximity = useCallback(() => {
    if (!location || stops.length === 0) {
      return;
    }

    const userCoord: [number, number] = [
      location.longitude,
      location.latitude,
    ];

    let closestStop: ItineraryStop | null = null;
    let closestDist = Infinity;

    for (const stop of stops) {
      const dist = haversineDistance(userCoord, stop.coordinates);
      if (dist < closestDist) {
        closestDist = dist;
        closestStop = stop;
      }
    }

    setNearestStop(closestStop);
    setDistanceToNearest(closestDist === Infinity ? null : closestDist);

    const insideStop =
      closestStop && closestDist <= radiusMeters ? closestStop : null;
    const insideStopId = insideStop?.id ?? null;

    if (insideStopId !== prevStopIdRef.current) {
      if (prevStopIdRef.current) {
        const leftStop = stops.find(s => s.id === prevStopIdRef.current);
        if (leftStop) {
          onStopLeft?.(leftStop);
        }
      }

      if (insideStop) {
        setVisitedStopIds(prev => new Set([...prev, insideStop.id]));
        onStopReached?.(insideStop);
        if (Platform.OS !== 'web') {
          Vibration.vibrate(200);
        }
      }

      setCurrentStopId(insideStopId);
      prevStopIdRef.current = insideStopId;
    }
  }, [location, stops, radiusMeters, onStopReached, onStopLeft]);

  useEffect(() => {
    checkProximity();
  }, [checkProximity]);

  return {currentStopId, visitedStopIds, nearestStop, distanceToNearest};
}
