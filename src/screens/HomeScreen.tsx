/**
 * HomeScreen — the main post-auth screen.
 *
 * Route flow:
 *  1. User adds stops and picks a mode.
 *  2. User taps "Generate Route" once — all 5 modes are fetched in parallel and cached.
 *  3. After that, switching transport mode is instant (served from cache, zero wait).
 *  4. "Generate Route" becomes "Start Trip" once a route is ready.
 *
 * Camera:
 *  • New stop added  → flyTo that stop.
 *  • Route ready     → fitAll (every stop + user position).
 *  • Mode switched   → fitAll instantly.
 */
import React, {useRef, useCallback, useState} from 'react';
import {StyleSheet, View, TouchableOpacity, Text, Alert, Dimensions} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../types/navigation';
import {Theme} from '../config/theme';
import useMapStore from '../store/useMapStore';
import useLocation from '../hooks/useLocation';
import {fetchRoute} from '../services/routing';
import MapContainer, {type MapContainerRef} from '../components/map/MapContainer';
import SearchHeader from '../components/common/ErrorBanner';
import StopsSheet from '../components/itinerary/ItinerarySheet';
import DrawerMenu from '../components/navigation/DrawerMenu';
import AIChatOverlay from '../components/chat/AIChatOverlay';
import type {Place, LngLat} from '../models/Location';
import type {ComputedRoute} from '../models/Route';
import {TRAVEL_MODES, type TravelMode} from '../config/constants';
import useAuthStore from '../store/useAuthStore';
import useAppColors from '../hooks/useAppColors';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

/** Fallback used before the sheet's first onLayout fires. */
const SHEET_HEIGHT_FALLBACK = Dimensions.get('window').height * 0.5;

/**
 * [top, right, bottom, left]
 * top:    clears the search header (safe-area ~47 + padding 8 + input 44 + breathing ≈ 170).
 * bottom: derived from SHEET_HEIGHT so fitBounds never hides a stop behind the sheet.
 */
const FIT_PADDING: [number, number, number, number] = [210, 60, SHEET_HEIGHT_FALLBACK - 20, 60];

export default function HomeScreen({}: Props) {
  const mapRef = useRef<MapContainerRef>(null);
  const {coordinates, onLocationUpdate} = useLocation();
  const logout  = useAuthStore((s) => s.logout);
  const profile = useAuthStore((s) => s.profile);

  /** Measured height of the bottom sheet — updated on every layout pass. */
  const [sheetHeight, setSheetHeight] = useState(SHEET_HEIGHT_FALLBACK);

  /** Controls the slide-in drawer menu. */
  const [drawerOpen, setDrawerOpen] = useState(false);

  const C = useAppColors();

  /**
   * Cache of pre-computed routes, keyed by TravelMode.
   * Populated the first time the user taps "Generate Route".
   * Cleared whenever stops change.
   */
  const routeCacheRef = useRef<Partial<Record<TravelMode, ComputedRoute>>>({});

  /* ─── Store selectors ─── */
  const selectedPlaces    = useMapStore((s) => s.selectedPlaces);
  const addPlace          = useMapStore((s) => s.addPlace);
  const removePlace       = useMapStore((s) => s.removePlace);
  const reorderPlaces     = useMapStore((s) => s.reorderPlaces);
  const clearPlaces       = useMapStore((s) => s.clearPlaces);
  const route             = useMapStore((s) => s.route);
  const setRoute          = useMapStore((s) => s.setRoute);
  const travelMode        = useMapStore((s) => s.travelMode);
  const setTravelMode     = useMapStore((s) => s.setTravelMode);
  const switchModeAndRoute = useMapStore((s) => s.switchModeAndRoute);
  const isRouting         = useMapStore((s) => s.isRouting);
  const setRouting        = useMapStore((s) => s.setRouting);
  const routeError        = useMapStore((s) => s.routeError);
  const setRouteError     = useMapStore((s) => s.setRouteError);
  const miloVisible       = useMapStore((s) => s.miloVisible);
  const setMiloVisible    = useMapStore((s) => s.setMiloVisible);

  /* ─────────────────────────────────────────────────────────────────
     Camera helpers
  ───────────────────────────────────────────────────────────────── */

  const fitAll = useCallback(
    (places: Place[]) => {
      const allCoords: LngLat[] = [
        coordinates,
        ...places.map((p) => p.coordinates),
      ];

      if (allCoords.length < 2) {
        mapRef.current?.flyTo(allCoords[0], 14);
        return;
      }

      let minLng = Infinity,  maxLng = -Infinity;
      let minLat = Infinity,  maxLat = -Infinity;
      for (const [lng, lat] of allCoords) {
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }

      mapRef.current?.fitBounds([maxLng, maxLat], [minLng, minLat], FIT_PADDING);
    },
    [coordinates],
  );

  /* ─── Place selected from search ─── */
  const handlePlaceSelected = useCallback(
    (place: Place) => {
      addPlace(place);
      // Adding a new stop invalidates the cache
      routeCacheRef.current = {};
      mapRef.current?.flyTo(place.coordinates, 14);
    },
    [addPlace],
  );

  /* ─── Marker press → fly to that stop ─── */
  const handleMarkerPress = useCallback(
    (index: number) => {
      const place = selectedPlaces[index];
      if (place) mapRef.current?.flyTo(place.coordinates, 15);
    },
    [selectedPlaces],
  );

  const buildWaypoints = useCallback((): LngLat[] => {
    return [coordinates, ...selectedPlaces.map((p) => p.coordinates)];
  }, [coordinates, selectedPlaces]);

  /* ─── Generate route — fetches ALL modes in parallel ─── */
  const handleGenerateRoute = useCallback(async () => {
    if (selectedPlaces.length < 1) return;
    setRouting(true);
    setRouteError(null);

    const waypoints = buildWaypoints();
    const allModes = TRAVEL_MODES.map((m) => m.key);

    // Fire all 5 requests at once — user waits only as long as the slowest one.
    const settled = await Promise.allSettled(
      allModes.map((m) => fetchRoute(waypoints, m)),
    );

    // Build the cache from whatever succeeded
    const newCache: Partial<Record<TravelMode, ComputedRoute>> = {};
    settled.forEach((result, i) => {
      if (result.status === 'fulfilled') {
        newCache[allModes[i]] = result.value;
      }
    });
    routeCacheRef.current = newCache;

    const currentRoute = newCache[travelMode];
    if (!currentRoute) {
      setRouteError('Failed to generate route. Please try again.');
      return; // setRouteError already sets isRouting: false
    }

    // Apply TSP-optimised stop order if applicable
    let placesToFit = selectedPlaces;
    if (currentRoute.optimizedPlaceIndices?.length) {
      const reordered = currentRoute.optimizedPlaceIndices
        .filter((i) => i >= 1)
        .map((wIdx) => selectedPlaces[wIdx - 1])
        .filter(Boolean) as Place[];
      if (reordered.length === selectedPlaces.length) {
        reorderPlaces(reordered, {keepRoute: true});
        placesToFit = reordered;
      }
    }

    setRoute(currentRoute);   // also sets isRouting: false
    fitAll(placesToFit);
  }, [
    selectedPlaces, travelMode,
    setRouting, setRouteError, setRoute, reorderPlaces, fitAll, buildWaypoints,
  ]);

  /**
   * Transport mode tapped:
   *  • If cache exists → switch mode + route atomically (zero flash, zero wait).
   *  • If no cache yet → just update mode, keep "Generate Route" visible.
   *  Either way, fit the camera immediately.
   */
  const handleSetTravelMode = useCallback(
    (mode: TravelMode) => {
      const cached = routeCacheRef.current[mode];

      if (cached !== undefined) {
        // Atomic update: mode and route change in the same render → no flash
        switchModeAndRoute(mode, cached);
      } else {
        // Cache empty (first time) — just switch mode
        setTravelMode(mode);
      }

      if (selectedPlaces.length > 0) {
        setTimeout(() => fitAll(selectedPlaces), 50);
      }
    },
    [switchModeAndRoute, setTravelMode, selectedPlaces, fitAll],
  );

  /* ─── Remove a stop (also invalidates cache) ─── */
  const handleRemovePlace = useCallback(
    (id: string) => {
      removePlace(id);
      routeCacheRef.current = {};
    },
    [removePlace],
  );

  /* ─── Clear all ─── */
  const handleClearAll = useCallback(() => {
    clearPlaces();
    routeCacheRef.current = {};
  }, [clearPlaces]);

  /* ─── Start trip ─── */
  const handleStartTrip = useCallback(() => {
    if (!route) return;
    Alert.alert(
      'Trip Started!',
      `Your ${travelMode} route is ready. Follow the highlighted path on the map.`,
      [{text: 'Got it', style: 'default'}],
    );
  }, [route, travelMode]);

  /* ─── Menu / drawer ─── */
  const handleMenuPress = useCallback(() => setDrawerOpen(true), []);

  const hasGenerated = Object.keys(routeCacheRef.current).length > 0;

  return (
    <View style={styles.container}>
      <MapContainer
        ref={mapRef}
        selectedPlaces={selectedPlaces}
        route={route}
        onLocationUpdate={onLocationUpdate}
        onMarkerPress={handleMarkerPress}
      />

      {/* Search header — hidden while drawer is open */}
      {!drawerOpen && (
        <SearchHeader
          proximity={coordinates}
          onPlaceSelected={handlePlaceSelected}
          onMenuPress={handleMenuPress}
        />
      )}

      <StopsSheet
        places={selectedPlaces}
        travelMode={travelMode}
        route={route}
        isRouting={isRouting}
        routeError={routeError}
        hasGenerated={hasGenerated}
        onRemovePlace={handleRemovePlace}
        onSetTravelMode={handleSetTravelMode}
        onGenerateRoute={handleGenerateRoute}
        onStartTrip={handleStartTrip}
        onClearAll={handleClearAll}
        onLayout={setSheetHeight}
      />

      {/* Center-route button — only visible when a route exists and drawer is closed */}
      {route && !isRouting && !drawerOpen && (
        <TouchableOpacity
          style={[styles.centerBtn, {bottom: sheetHeight + 12, backgroundColor: C.bg}]}
          onPress={() => fitAll(selectedPlaces)}
          activeOpacity={0.8}>
          <Ionicons name="locate" size={20} color={Theme.primary} />
        </TouchableOpacity>
      )}

      {/* Milo CTA — hidden while drawer is open */}
      {!miloVisible && !drawerOpen && selectedPlaces.length === 0 && (
        <TouchableOpacity
          style={styles.miloCta}
          onPress={() => setMiloVisible(true)}
          activeOpacity={0.8}>
          <Ionicons name="sparkles" size={18} color="#FFF" />
          <Text style={styles.miloCtaText}>Chat with Milo</Text>
        </TouchableOpacity>
      )}

      <AIChatOverlay
        visible={miloVisible}
        onClose={() => setMiloVisible(false)}
        userLocation={coordinates}
      />

      {/* Slide-in drawer menu */}
      <DrawerMenu
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        userName={profile.name}
        userHandle={profile.handle}
        userEmail={profile.email}
        onChatWithMilo={() => setMiloVisible(true)}
        onLogout={logout}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {flex: 1},
  centerBtn: {
    position: 'absolute',
    right: 16,
    // bottom is set dynamically via sheetHeight state
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.18,
    shadowRadius: 5,
    elevation: 6,
    zIndex: 50,
  },
  miloCta: {
    position: 'absolute',
    bottom: 32,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    height: 52,
    borderRadius: 26,
    backgroundColor: Theme.primary,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 8,
    zIndex: 50,
  },
  miloCtaText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFF',
    letterSpacing: 0.2,
  },
});
