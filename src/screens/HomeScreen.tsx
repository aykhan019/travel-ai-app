/**
 * HomeScreen — the main post-auth screen.
 *
 * Route flow:
 *  1. User adds stops and picks a mode.
 *  2. User taps "Generate Route" once — all 5 modes are fetched in parallel and cached.
 *  3. After that, switching transport mode is instant (served from cache, zero wait).
 *  4. "Generate Route" becomes "Start Trip" once a route is ready.
 *
 * Trip flow (after "Start Trip"):
 *  5. Trip mode activates — ItinerarySheet hides, TripNavigationBar + TripBottomBar appear.
 *  6. User taps "I'm Here" when they reach each stop → arrival celebration.
 *  7. User advances through stops → progress tracked.
 *  8. All stops visited → TripSummarySheet with stats.
 *
 * Camera:
 *  • New stop added  → flyTo that stop.
 *  • Route ready     → fitAll (every stop + user position).
 *  • Mode switched   → fitAll instantly.
 *  • Trip active     → camera follows user with heading.
 */
import React, {useRef, useCallback, useState, useEffect} from 'react';
import {StyleSheet, View, TouchableOpacity, Text, Dimensions, Platform} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../types/navigation';
import {Theme} from '../config/theme';
import useMapStore from '../store/useMapStore';
import useTripStore from '../store/useTripStore';
import useLocation from '../hooks/useLocation';
import {fetchRoute} from '../services/routing';
import MapContainer, {type MapContainerRef} from '../components/map/MapContainer';
import SearchHeader from '../components/common/ErrorBanner';
import StopsSheet from '../components/itinerary/ItinerarySheet';
import DrawerMenu from '../components/navigation/DrawerMenu';
import AIChatOverlay from '../components/chat/AIChatOverlay';
import TripNavigationBar from '../components/trip/TripNavigationBar';
import TripBottomBar from '../components/trip/TripBottomBar';
import StopArrivalSheet from '../components/trip/StopArrivalSheet';
import TripSummarySheet from '../components/trip/TripSummarySheet';
import PreviousTripsSheet from '../components/trip/PreviousTripsSheet';
import SavedTripsSheet from '../components/trip/SavedTripsSheet';
import SavedPlacesSheet from '../components/trip/SavedPlacesSheet';
import ExploreRoutesSheet from '../components/trip/ExploreRoutesSheet';
import SettingsSheet from '../components/settings/SettingsSheet';
import HelpSupportSheet from '../components/settings/HelpSupportSheet';
import EditProfileSheet from '../components/settings/EditProfileSheet';
import useSettingsStore from '../store/useSettingsStore';
import type {Place, LngLat} from '../models/Location';
import type {ExploreRoute} from '../services/exploreRoutes';
import type {ComputedRoute} from '../models/Route';
import {TRAVEL_MODES, type TravelMode} from '../config/constants';
import useAuthStore from '../store/useAuthStore';
import useTripHistoryStore, {type SavedTrip} from '../store/useTripHistoryStore';
import useSavedTripsStore from '../store/useSavedTripsStore';
import useSavedPlacesStore from '../store/useSavedPlacesStore';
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

/** Padding used during trip mode (less top space since nav bar replaces search) */
const TRIP_FIT_PADDING: [number, number, number, number] = [180, 60, 200, 60];

export default function HomeScreen({navigation}: Props) {
  const mapRef = useRef<MapContainerRef>(null);
  const {coordinates, onLocationUpdate} = useLocation();
  const logout  = useAuthStore((s) => s.logout);
  const profile = useAuthStore((s) => s.profile);

  /** Measured height of the bottom sheet — updated on every layout pass. */
  const [sheetHeight, setSheetHeight] = useState(SHEET_HEIGHT_FALLBACK);

  /** Controls the slide-in drawer menu. */
  const [drawerOpen, setDrawerOpen] = useState(false);

  /** Controls the Previous Trips sheet. */
  const [previousTripsOpen, setPreviousTripsOpen] = useState(false);

  /** Controls the Saved Trips sheet. */
  const [savedTripsOpen, setSavedTripsOpen] = useState(false);

  /** Controls the Saved Places sheet. */
  const [savedPlacesOpen, setSavedPlacesOpen] = useState(false);

  /** Controls the Explore Routes sheet. */
  const [exploreRoutesOpen, setExploreRoutesOpen] = useState(false);

  /** Controls the Settings sheet. */
  const [settingsOpen, setSettingsOpen] = useState(false);

  /** Controls the Help & Support sheet. */
  const [helpSupportOpen, setHelpSupportOpen] = useState(false);

  /** Controls the Edit Profile sheet. */
  const [editProfileOpen, setEditProfileOpen] = useState(false);

  const C = useAppColors();

  /* Load trip history from AsyncStorage on mount */
  const loadTripHistory = useTripHistoryStore((s) => s.load);
  const addTripToHistory = useTripHistoryStore((s) => s.addTrip);
  useEffect(() => { loadTripHistory(); }, [loadTripHistory]);

  /* Load saved trips from AsyncStorage on mount */
  const loadSavedTrips = useSavedTripsStore((s) => s.load);
  useEffect(() => { loadSavedTrips(); }, [loadSavedTrips]);

  /* Load saved places from AsyncStorage on mount */
  const loadSavedPlaces = useSavedPlacesStore((s) => s.load);
  useEffect(() => { loadSavedPlaces(); }, [loadSavedPlaces]);

  /* Load settings from AsyncStorage on mount */
  const loadSettings = useSettingsStore((s) => s.load);
  const defaultTravelMode = useSettingsStore((s) => s.defaultTravelMode);
  const settingsHydrated = useSettingsStore((s) => s._hydrated);
  const mapStylePref = useSettingsStore((s) => s.mapStyle);
  const showTraffic = useSettingsStore((s) => s.showTraffic);
  useEffect(() => { loadSettings(); }, [loadSettings]);

  /* Apply default travel mode from settings once hydrated */
  useEffect(() => {
    if (settingsHydrated) {
      setTravelMode(defaultTravelMode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingsHydrated]);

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

  /* ─── Trip store selectors ─── */
  const tripStatus     = useTripStore((s) => s.status);
  const startTrip      = useTripStore((s) => s.startTrip);
  const arriveAtStop   = useTripStore((s) => s.arriveAtStop);
  const advanceToNextLeg = useTripStore((s) => s.advanceToNextLeg);
  const endTrip        = useTripStore((s) => s.endTrip);
  const tripCurrentLeg = useTripStore((s) => s.currentLegIndex);
  const tripPlaces     = useTripStore((s) => s.places);
  const tripVisited    = useTripStore((s) => s.visitedStopIndices);
  const tripRoute      = useTripStore((s) => s.route);
  const tripStartedAt  = useTripStore((s) => s.tripStartedAt);

  const isTripActive = tripStatus === 'active' || tripStatus === 'arrived';

  /* ─────────────────────────────────────────────────────────────────
     Camera helpers
  ───────────────────────────────────────────────────────────────── */

  const fitAll = useCallback(
    (places: Place[], tripMode = false) => {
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

      const padding = tripMode ? TRIP_FIT_PADDING : FIT_PADDING;
      mapRef.current?.fitBounds([maxLng, maxLat], [minLng, minLat], padding);
    },
    [coordinates],
  );

  /** During trip, follow user position on the map */
  useEffect(() => {
    if (tripStatus === 'active' && coordinates) {
      // Gently move camera to user's position during active navigation
      mapRef.current?.flyTo(coordinates, 15);
    }
  }, [tripStatus, coordinates]);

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
    setTravelMode(defaultTravelMode);
  }, [clearPlaces, setTravelMode, defaultTravelMode]);

  /* ─── Repeat a previous/saved trip ─── */
  const handleRepeatTrip = useCallback(
    (trip: SavedTrip) => {
      // Clear existing state
      clearPlaces();
      routeCacheRef.current = {};

      // Load the trip's places as stops
      const placesToAdd: Place[] = trip.places.map((p, i) => ({
        id: `repeat-${trip.id}-${i}-${Date.now()}`,
        name: p.name,
        address: p.address,
        coordinates: p.coordinates,
      }));
      placesToAdd.forEach((p) => addPlace(p));

      // Set the original travel mode
      setTravelMode(trip.mode);

      // Close all sheets
      setPreviousTripsOpen(false);
      setSavedTripsOpen(false);

      // Fit camera to the new stops after a brief delay
      setTimeout(() => fitAll(placesToAdd), 200);
    },
    [clearPlaces, addPlace, setTravelMode, fitAll],
  );

  /* ─── Plan a trip from Explore Routes ─── */
  const handlePlanTrip = useCallback(
    (exploreRoute: ExploreRoute) => {
      // Clear existing state
      clearPlaces();
      routeCacheRef.current = {};

      // Load the route's stops as places
      const placesToAdd: Place[] = exploreRoute.stops.map((s, i) => ({
        id: `explore-${exploreRoute.id}-${i}-${Date.now()}`,
        name: s.name,
        address: s.address,
        coordinates: s.coordinates,
      }));
      placesToAdd.forEach((p) => addPlace(p));

      // Set the route's travel mode
      setTravelMode(exploreRoute.mode);

      // Close the explore routes sheet
      setExploreRoutesOpen(false);

      // Fit camera to the new stops after a brief delay
      setTimeout(() => fitAll(placesToAdd), 200);
    },
    [clearPlaces, addPlace, setTravelMode, fitAll],
  );

  /* ─────────────────────────────────────────────────────────────────
     Trip actions
  ───────────────────────────────────────────────────────────────── */

  const handleStartTrip = useCallback(() => {
    if (!route) return;
    startTrip(route, selectedPlaces);
    // Fit camera to show full route in trip mode
    setTimeout(() => fitAll(selectedPlaces, true), 100);
  }, [route, selectedPlaces, startTrip, fitAll]);

  /** User taps "I'm Here" in the bottom bar */
  const handleManualArrival = useCallback(() => {
    arriveAtStop();
  }, [arriveAtStop]);

  /** User taps "Next Stop" in the arrival sheet */
  const handleAdvance = useCallback(() => {
    advanceToNextLeg();
    // After advancing, fit camera to remaining stops
    if (tripPlaces.length > 0) {
      setTimeout(() => fitAll(tripPlaces, true), 200);
    }
  }, [advanceToNextLeg, tripPlaces, fitAll]);

  /** Save current trip snapshot to history before ending. */
  const saveTripToHistory = useCallback(() => {
    if (!tripRoute || tripPlaces.length === 0) return;
    const now = Date.now();
    const saved: SavedTrip = {
      id: `trip-${now}`,
      startedAt: tripStartedAt ? new Date(tripStartedAt).toISOString() : new Date().toISOString(),
      endedAt: new Date(now).toISOString(),
      durationSeconds: tripStartedAt ? Math.floor((now - tripStartedAt) / 1000) : 0,
      distanceMeters: tripRoute.totalDistanceMeters,
      mode: tripRoute.mode,
      places: tripPlaces.map((p) => ({
        name: p.name,
        address: p.address,
        coordinates: p.coordinates,
      })),
      visitedCount: tripVisited.length,
      totalStops: tripPlaces.length,
    };
    addTripToHistory(saved);
  }, [tripRoute, tripPlaces, tripVisited, tripStartedAt, addTripToHistory]);

  /** End trip — either from nav bar or arrival sheet */
  const handleEndTrip = useCallback(() => {
    saveTripToHistory();
    endTrip();
    clearPlaces();
    routeCacheRef.current = {};
    setTravelMode(defaultTravelMode);
  }, [endTrip, saveTripToHistory, clearPlaces, setTravelMode, defaultTravelMode]);

  /** Trip completed — "Done" from summary */
  const handleTripDone = useCallback(() => {
    saveTripToHistory();
    endTrip();
    clearPlaces();
    routeCacheRef.current = {};
    setTravelMode(defaultTravelMode);
  }, [endTrip, saveTripToHistory, clearPlaces, setTravelMode, defaultTravelMode]);

  /** Center route during trip */
  const handleCenterRoute = useCallback(() => {
    const placesToFit = isTripActive ? tripPlaces : selectedPlaces;
    fitAll(placesToFit, isTripActive);
  }, [isTripActive, tripPlaces, selectedPlaces, fitAll]);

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
        tripActive={isTripActive}
        visitedStopIndices={isTripActive ? tripVisited : undefined}
        currentLegIndex={isTripActive ? tripCurrentLeg : undefined}
        mapStylePref={mapStylePref}
        showTraffic={showTraffic}
      />

      {/* ─── Planning mode UI ─── */}
      {!isTripActive && tripStatus !== 'completed' && (
        <>
          {/* Search header — hidden while drawer, previous trips, or saved trips sheet is open */}
          {!drawerOpen && !previousTripsOpen && !savedTripsOpen && !savedPlacesOpen && !exploreRoutesOpen && !settingsOpen && !helpSupportOpen && !editProfileOpen && (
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

          {/* Center-route button — only visible when a route exists and drawer/trips sheets are closed */}
          {route && !isRouting && !drawerOpen && !previousTripsOpen && !savedTripsOpen && !savedPlacesOpen && !exploreRoutesOpen && !settingsOpen && !helpSupportOpen && !editProfileOpen && (
            <TouchableOpacity
              style={[styles.centerBtn, {bottom: sheetHeight + 12, backgroundColor: C.bg}]}
              onPress={() => fitAll(selectedPlaces)}
              activeOpacity={0.8}>
              <Ionicons name="locate" size={20} color={Theme.primary} />
            </TouchableOpacity>
          )}
        </>
      )}

      {/* ─── Trip mode UI ─── */}
      {isTripActive && (
        <>
          <TripNavigationBar
            onEndTrip={handleEndTrip}
            onCenterRoute={handleCenterRoute}
          />
          <TripBottomBar
            onArrived={handleManualArrival}
          />
        </>
      )}

      {/* Stop arrival celebration */}
      <StopArrivalSheet
        onContinue={handleAdvance}
        onEndTrip={handleEndTrip}
      />

      {/* Trip completion summary */}
      <TripSummarySheet onDone={handleTripDone} />

      {/* Milo CTA — hidden while drawer is open or trip is active */}
      {!miloVisible && !drawerOpen && !previousTripsOpen && !savedTripsOpen && !savedPlacesOpen && !exploreRoutesOpen && !settingsOpen && !helpSupportOpen && !editProfileOpen && !isTripActive && tripStatus !== 'completed' && selectedPlaces.length === 0 && (
        <TouchableOpacity
          style={[styles.miloCta, styles.miloctaGradient]}
          onPress={() => setMiloVisible(true)}
          activeOpacity={0.75}>
          <View style={styles.miloIconWrap}>
            <Ionicons name="sparkles" size={18} color="#FFF" />
          </View>
          <Text style={styles.miloCtaText}>Chat with Milo</Text>
        </TouchableOpacity>
      )}

      <AIChatOverlay
        visible={miloVisible}
        onClose={() => setMiloVisible(false)}
        userLocation={coordinates}
      />

      {/* Slide-in drawer menu — hidden during trip */}
      {!isTripActive && tripStatus !== 'completed' && (
        <DrawerMenu
          visible={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          userName={profile.name}
          userHandle={profile.handle}
          userEmail={profile.email}
          onChatWithMilo={() => setMiloVisible(true)}
          onPreviousTrips={() => {
            setDrawerOpen(false);
            setTimeout(() => setPreviousTripsOpen(true), 200);
          }}
          onSavedTrips={() => {
            setDrawerOpen(false);
            setTimeout(() => setSavedTripsOpen(true), 200);
          }}
          onSavedPlaces={() => {
            setDrawerOpen(false);
            setTimeout(() => setSavedPlacesOpen(true), 200);
          }}
          onExploreRoutes={() => {
            setDrawerOpen(false);
            setTimeout(() => setExploreRoutesOpen(true), 200);
          }}
          onSettings={() => {
            setDrawerOpen(false);
            setTimeout(() => setSettingsOpen(true), 200);
          }}
          onHelpSupport={() => {
            setDrawerOpen(false);
            setTimeout(() => setHelpSupportOpen(true), 200);
          }}
          onEditProfile={() => {
            setDrawerOpen(false);
            setTimeout(() => setEditProfileOpen(true), 200);
          }}
          onLogout={() => {
            logout();
            navigation.reset({index: 0, routes: [{name: 'Login'}]});
          }}
        />
      )}

      {/* Previous Trips sheet */}
      <PreviousTripsSheet
        visible={previousTripsOpen}
        onClose={() => {
          setPreviousTripsOpen(false);
          setTimeout(() => setDrawerOpen(true), 200);
        }}
        onRepeatTrip={handleRepeatTrip}
      />

      {/* Saved Trips sheet */}
      <SavedTripsSheet
        visible={savedTripsOpen}
        onClose={() => {
          setSavedTripsOpen(false);
          setTimeout(() => setDrawerOpen(true), 200);
        }}
        onRepeatTrip={handleRepeatTrip}
      />

      {/* Saved Places sheet */}
      <SavedPlacesSheet
        visible={savedPlacesOpen}
        onClose={() => {
          setSavedPlacesOpen(false);
          setTimeout(() => setDrawerOpen(true), 200);
        }}
        onAddToTrip={(place) => {
          // Add the saved place as a stop and close the sheet
          addPlace({id: place.id, name: place.name, address: place.address, coordinates: place.coordinates});
          routeCacheRef.current = {};
          setSavedPlacesOpen(false);
          mapRef.current?.flyTo(place.coordinates, 14);
        }}
      />

      {/* Explore Routes sheet */}
      <ExploreRoutesSheet
        visible={exploreRoutesOpen}
        onClose={() => {
          setExploreRoutesOpen(false);
          setTimeout(() => setDrawerOpen(true), 200);
        }}
        userLocation={coordinates}
        onPlanTrip={handlePlanTrip}
        onAskMilo={() => setMiloVisible(true)}
      />

      {/* Settings sheet */}
      <SettingsSheet
        visible={settingsOpen}
        onClose={() => {
          setSettingsOpen(false);
          setTimeout(() => setDrawerOpen(true), 200);
        }}
      />

      {/* Help & Support sheet */}
      <HelpSupportSheet
        visible={helpSupportOpen}
        onClose={() => {
          setHelpSupportOpen(false);
          setTimeout(() => setDrawerOpen(true), 200);
        }}
      />

      {/* Edit Profile sheet */}
      <EditProfileSheet
        visible={editProfileOpen}
        onClose={() => {
          setEditProfileOpen(false);
          setTimeout(() => setDrawerOpen(true), 200);
        }}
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
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 0,
    height: 54,
    borderRadius: 27,
    backgroundColor: Theme.primary,
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: {width: 0, height: 4},
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {elevation: 10},
    }),
    zIndex: 50,
  },
  miloctaGradient: {
    borderWidth: 2,
    borderColor: Theme.primaryLight,
  },
  miloIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  miloCtaText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFF',
    letterSpacing: 0.3,
  },
});
