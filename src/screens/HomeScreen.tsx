/**
 * HomeScreen — the main post-auth screen.
 * Composes: MapContainer, SearchHeader, StopsSheet, AIChatOverlay, Milo FAB.
 */
import React, {useRef, useCallback} from 'react';
import {StyleSheet, View, TouchableOpacity, Text, Alert} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../types/navigation';
import {Theme} from '../config/theme';
import useMapStore from '../store/useMapStore';
import useLocation from '../hooks/useLocation';
import {fetchRoute} from '../services/routing';
import MapContainer, {type MapContainerRef} from '../components/map/MapContainer';
import SearchHeader from '../components/common/ErrorBanner'; // repurposed file
import StopsSheet from '../components/itinerary/ItinerarySheet'; // repurposed file
import AIChatOverlay from '../components/chat/AIChatOverlay';
import type {Place, LngLat} from '../models/Location';
import useAuthStore from '../store/useAuthStore';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export default function HomeScreen({}: Props) {
  const mapRef = useRef<MapContainerRef>(null);
  const {coordinates, onLocationUpdate} = useLocation();
  const logout = useAuthStore((s) => s.logout);

  /* ─── Store selectors ─── */
  const selectedPlaces = useMapStore((s) => s.selectedPlaces);
  const addPlace = useMapStore((s) => s.addPlace);
  const removePlace = useMapStore((s) => s.removePlace);
  const clearPlaces = useMapStore((s) => s.clearPlaces);
  const route = useMapStore((s) => s.route);
  const setRoute = useMapStore((s) => s.setRoute);
  const travelMode = useMapStore((s) => s.travelMode);
  const setTravelMode = useMapStore((s) => s.setTravelMode);
  const isRouting = useMapStore((s) => s.isRouting);
  const setRouting = useMapStore((s) => s.setRouting);
  const routeError = useMapStore((s) => s.routeError);
  const setRouteError = useMapStore((s) => s.setRouteError);
  const miloVisible = useMapStore((s) => s.miloVisible);
  const setMiloVisible = useMapStore((s) => s.setMiloVisible);

  /* ─── Place selected from search ─── */
  const handlePlaceSelected = useCallback(
    (place: Place) => {
      addPlace(place);
      mapRef.current?.flyTo(place.coordinates, 14);
    },
    [addPlace],
  );

  /* ─── Fit camera to all markers ─── */
  const fitToPlaces = useCallback(
    (places: Place[]) => {
      if (places.length < 2) return;
      let minLng = Infinity, maxLng = -Infinity;
      let minLat = Infinity, maxLat = -Infinity;
      for (const p of places) {
        const [lng, lat] = p.coordinates;
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }
      mapRef.current?.fitBounds([maxLng, maxLat], [minLng, minLat], [100, 100, 350, 100]);
    },
    [],
  );

  /* ─── Marker press → fly to ─── */
  const handleMarkerPress = useCallback(
    (index: number) => {
      const place = selectedPlaces[index];
      if (place) mapRef.current?.flyTo(place.coordinates, 15);
    },
    [selectedPlaces],
  );

  /* ─── Generate route ─── */
  const handleGenerateRoute = useCallback(async () => {
    if (selectedPlaces.length < 1) return;
    setRouting(true);
    setRouteError(null);

    try {
      // Always start from the user's current location (real GPS or mock),
      // then visit each selected stop in order.
      const origin: LngLat = coordinates;
      const waypoints: LngLat[] = [origin, ...selectedPlaces.map((p) => p.coordinates)];

      const computed = await fetchRoute(waypoints, travelMode);
      setRoute(computed);
      fitToPlaces(selectedPlaces);
    } catch (err: any) {
      setRouteError(err?.message || 'Failed to generate route');
    }
  }, [selectedPlaces, coordinates, travelMode, setRouting, setRouteError, setRoute, fitToPlaces]);

  /* ─── Menu press ─── */
  const handleMenuPress = useCallback(() => {
    Alert.alert('Menu', 'What would you like to do?', [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Log out', style: 'destructive', onPress: logout},
    ]);
  }, [logout]);

  return (
    <View style={styles.container}>
      {/* Full-screen map */}
      <MapContainer
        ref={mapRef}
        selectedPlaces={selectedPlaces}
        route={route}
        onLocationUpdate={onLocationUpdate}
        onMarkerPress={handleMarkerPress}
      />

      {/* Search header */}
      <SearchHeader
        proximity={coordinates}
        onPlaceSelected={handlePlaceSelected}
        onMenuPress={handleMenuPress}
      />

      {/* Stops bottom sheet */}
      <StopsSheet
        places={selectedPlaces}
        travelMode={travelMode}
        route={route}
        isRouting={isRouting}
        routeError={routeError}
        onRemovePlace={removePlace}
        onSetTravelMode={setTravelMode}
        onGenerateRoute={handleGenerateRoute}
        onClearAll={clearPlaces}
      />

      {/* Milo FAB */}
      {!miloVisible && selectedPlaces.length === 0 && (
        <TouchableOpacity
          style={styles.miloFab}
          onPress={() => setMiloVisible(true)}
          activeOpacity={0.8}>
          <Text style={styles.miloFabText}>🤖</Text>
        </TouchableOpacity>
      )}

      {/* Milo overlay */}
      <AIChatOverlay
        visible={miloVisible}
        onClose={() => setMiloVisible(false)}
        userLocation={coordinates}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1},
  miloFab: {
    position: 'absolute',
    bottom: 32,
    alignSelf: 'center',
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Theme.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 8,
    zIndex: 50,
  },
  miloFabText: {fontSize: 28},
});
