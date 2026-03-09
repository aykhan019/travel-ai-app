import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import BottomSheet, {BottomSheetFlatList} from '@gorhom/bottom-sheet';
import Mapbox from '@rnmapbox/maps';
import Config from 'react-native-config';
import type {DrawerScreenProps} from '@react-navigation/drawer';
import type {DrawerParamList} from '../types/navigation';
import MapContainer from '../components/map/MapContainer';
import type {MapContainerRef} from '../components/map/MapContainer';
import type {SelectedPlace} from '../types/places';
import type {
  ItineraryContract,
  ItineraryStop,
  RouteOption,
  RouteSegment,
  TravelMode,
} from '../types/itinerary';
import {
  suggestPlaces,
  retrievePlace,
  type SearchSuggestion,
} from '../services/geocoding';
import {cacheItinerary, getCachedItinerary} from '../services/api';
import {generateLocalItinerary} from '../services/routeGenerator';
import {fetchDirections} from '../services/directions';
import {formatDuration, formatDistance} from '../utils/time';
import useLocation from '../hooks/useLocation';
import useGeofence from '../hooks/useGeofence';
import Ionicons from 'react-native-vector-icons/Ionicons';
import ItineraryCard from '../components/itinerary/ItineraryCard';
import ErrorBanner from '../components/common/ErrorBanner';
import AIChatOverlay from '../components/chat/AIChatOverlay';
import useNavStore from '../store/useNavStore';
import type {NavTransportMode, NavPoint} from '../store/useNavStore';

type MainMapScreenProps = DrawerScreenProps<DrawerParamList, 'MainMap'>;

type ScreenMode = 'selection' | 'itinerary';

const NAV_MODE_TO_TRAVEL: Record<NavTransportMode, TravelMode> = {
  walking: 'walk',
  driving: 'drive',
  transit: 'transit',
};

const DUMMY_RESTAURANTS: NavPoint[] = [
  {name: 'Cafe de Flore', coordinates: [2.3326, 48.854]},
  {name: 'Le Petit Cler', coordinates: [2.3065, 48.857]},
  {name: 'Chez Janou', coordinates: [2.3618, 48.8533]},
];

const ALL_MODES: TravelMode[] = ['walk', 'cycle', 'drive', 'transit'];

const MODE_ICONS: Record<TravelMode, string> = {
  walk: 'walk',
  cycle: 'bicycle',
  drive: 'car',
  transit: 'train',
};

const MODE_COLORS: Record<TravelMode, string> = {
  walk: '#3B82F6',
  cycle: '#10B981',
  drive: '#F59E0B',
  transit: '#8B5CF6',
};

interface ListItem {
  type: 'stop' | 'segment';
  stop?: ItineraryStop;
  segment?: RouteSegment;
  segmentIndex?: number;
  key: string;
}

export default function MainMapScreen({navigation}: MainMapScreenProps) {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const mapRef = useRef<MapContainerRef>(null);
  const sheetRef = useRef<BottomSheet>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [mapReady, setMapReady] = useState(false);
  const [mode, setMode] = useState<ScreenMode>('selection');
  const [chatVisible, setChatVisible] = useState(false);

  // Selection state
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [dropdownVisible, setDropdownVisible] = useState(false);
  const [selectedPlaces, setSelectedPlaces] = useState<SelectedPlace[]>([]);

  // Itinerary state
  const [itinerary, setItinerary] = useState<ItineraryContract | null>(null);
  const [activeStopIndex, setActiveStopIndex] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, setWarnings] = useState<string[]>([]);
  const [cachedBanner, setCachedBanner] = useState<string | null>(null);
  const [loadingModes, setLoadingModes] = useState<Record<number, TravelMode | null>>({});

  // Navigation store
  const navState = useNavStore(s => s.navState);
  const navDestination = useNavStore(s => s.destination);
  const navWaypoint = useNavStore(s => s.waypoint);
  const transportMode = useNavStore(s => s.transportMode);
  const navLegs = useNavStore(s => s.legs);
  const estimatedDurations = useNavStore(s => s.estimatedDurations);
  const isLoadingRoute = useNavStore(s => s.isLoadingRoute);
  const hungrySheetVisible = useNavStore(s => s.hungrySheetVisible);
  const {
    startRouteSelection,
    selectMode,
    startNavigation,
    insertWaypoint,
    swapWaypoint,
    showHungrySheet,
    hideHungrySheet,
    stopNavigation,
    setLegs,
    setEstimatedDurations,
    setLoading: setNavLoading,
  } = useNavStore.getState();

  const modeSheetRef = useRef<BottomSheet>(null);
  const restaurantSheetRef = useRef<BottomSheet>(null);
  const modeSnapPoints = useMemo(() => ['35%'], []);
  const restaurantSnapPoints = useMemo(() => ['40%'], []);

  // Location + geofencing
  const {location, hasRealGPS, onLocationUpdate, requestPermission} = useLocation();
  const hasCenteredOnUser = useRef(false);
  const [previewRoute, setPreviewRoute] = useState<RouteSegment | null>(null);
  const searchProximityRef = useRef<[number, number] | undefined>(undefined);
  if (hasRealGPS) {
    searchProximityRef.current = [location.longitude, location.latitude];
  }
  const geofence = useGeofence({
    stops: itinerary?.stops ?? [],
    location,
    onStopReached: stop => {
      const idx = (itinerary?.stops ?? []).findIndex(s => s.id === stop.id);
      if (idx >= 0) {
        setActiveStopIndex(idx);
      }
    },
  });

  const snapPoints = useMemo(() => ['15%', '45%', '85%'], []);

  // ─── Mapbox init + location permissions ───
  useEffect(() => {
    const token = Config.MAPBOX_PUBLIC_TOKEN;
    if (token && token !== 'pk.your_token_here') {
      try {
        Mapbox.setAccessToken(token);
        setMapReady(true);
        requestPermission();
      } catch {}
    }
  }, [requestPermission]);

  // ─── Try loading cached itinerary on mount ───
  useEffect(() => {
    (async () => {
      const cached = await getCachedItinerary();
      if (cached) {
        setItinerary(cached.data);
        setMode('itinerary');
        const mins = Math.round(cached.ageMs / 60000);
        setCachedBanner(
          mins < 60
            ? `Showing cached itinerary from ${mins}min ago`
            : `Showing cached itinerary from ${Math.round(mins / 60)}h ago`,
        );
        setTimeout(() => setCachedBanner(null), 5000);
      }
    })();
  }, []);

  // ─── Center on user's real location on first GPS fix ───
  useEffect(() => {
    if (navState !== 'idle') {
      return;
    }
    if (hasRealGPS && !hasCenteredOnUser.current && mode === 'selection') {
      hasCenteredOnUser.current = true;
      mapRef.current?.flyTo([location.longitude, location.latitude], 14);
    }
  }, [hasRealGPS, location.longitude, location.latitude, mode, navState]);

  // ─── Preview route: current location → first selected place ───
  const firstPlaceId = selectedPlaces[0]?.id ?? null;

  useEffect(() => {
    if (mode !== 'selection' || !firstPlaceId || !hasRealGPS) {
      setPreviewRoute(null);
      return;
    }

    const firstPlace = selectedPlaces[0];
    const userCoords: [number, number] = [location.longitude, location.latitude];
    let cancelled = false;

    (async () => {
      try {
        const route = await fetchDirections(userCoords, firstPlace.coordinates, 'walk');
        if (!cancelled) {
          setPreviewRoute({
            fromStopId: 'user-location',
            toStopId: firstPlace.id,
            mode: 'walk',
            ...route,
          });
        }
      } catch {
        if (!cancelled) {
          setPreviewRoute(null);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // Re-fetch only when the first place changes, not on every GPS tick
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firstPlaceId, mode, hasRealGPS]);

  // ─── Fly to active stop ───
  useEffect(() => {
    if (!itinerary || mode !== 'itinerary' || navState !== 'idle') {
      return;
    }
    const stop = itinerary.stops[activeStopIndex];
    if (stop) {
      mapRef.current?.flyTo(stop.coordinates, 15);
    }
  }, [activeStopIndex, itinerary, mode, navState]);

  // ─── Fit all stops when itinerary loads ───
  useEffect(() => {
    if (!itinerary || mode !== 'itinerary') {
      return;
    }
    const stops = itinerary.stops;
    const lngs = stops.map(s => s.coordinates[0]);
    const lats = stops.map(s => s.coordinates[1]);
    setTimeout(() => {
      if (stops.length === 1) {
        mapRef.current?.flyTo(stops[0].coordinates, 14);
        return;
      }
      let ne: [number, number] = [Math.max(...lngs), Math.max(...lats)];
      let sw: [number, number] = [Math.min(...lngs), Math.min(...lats)];
      const minSpan = 0.008;
      if (ne[0] - sw[0] < minSpan) {
        const c = (ne[0] + sw[0]) / 2;
        ne = [c + minSpan / 2, ne[1]];
        sw = [c - minSpan / 2, sw[1]];
      }
      if (ne[1] - sw[1] < minSpan) {
        const c = (ne[1] + sw[1]) / 2;
        ne = [ne[0], c + minSpan / 2];
        sw = [sw[0], c - minSpan / 2];
      }
      mapRef.current?.fitBounds(ne, sw, [80, 80, 320, 80]);
    }, 300);
  }, [itinerary, mode]);

  // ─── Navigation: compute estimated durations when selecting route ───
  useEffect(() => {
    if (navState !== 'selecting_route' || !navDestination || !hasRealGPS) {
      return;
    }
    const userCoords: [number, number] = [location.longitude, location.latitude];
    const toRad = (d: number) => (d * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(navDestination.coordinates[1] - userCoords[1]);
    const dLon = toRad(navDestination.coordinates[0] - userCoords[0]);
    const h =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(userCoords[1])) *
        Math.cos(toRad(navDestination.coordinates[1])) *
        Math.sin(dLon / 2) ** 2;
    const distKm = 2 * R * Math.asin(Math.sqrt(h));
    setEstimatedDurations({
      walking: Math.max(1, Math.round((distKm / 5) * 60)),
      driving: Math.max(1, Math.round((distKm / 30) * 60)),
      transit: Math.max(1, Math.round((distKm / 25) * 60)),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navState, navDestination]);

  // ─── Navigation: fetch route when navigating starts or waypoints change ───
  useEffect(() => {
    if (navState !== 'navigating' || !navDestination || !hasRealGPS) {
      return;
    }
    let cancelled = false;
    const userCoords: [number, number] = [location.longitude, location.latitude];
    const travelMode = NAV_MODE_TO_TRAVEL[transportMode];

    (async () => {
      setNavLoading(true);
      try {
        if (navWaypoint) {
          const [leg1, leg2] = await Promise.all([
            fetchDirections(userCoords, navWaypoint.coordinates, travelMode),
            fetchDirections(navWaypoint.coordinates, navDestination.coordinates, travelMode),
          ]);
          if (!cancelled) {
            setLegs([
              {geometry: leg1.geometry, durationMinutes: leg1.durationMinutes, distanceMeters: leg1.distanceMeters},
              {geometry: leg2.geometry, durationMinutes: leg2.durationMinutes, distanceMeters: leg2.distanceMeters},
            ]);
          }
        } else {
          const route = await fetchDirections(userCoords, navDestination.coordinates, travelMode);
          if (!cancelled) {
            setLegs([{geometry: route.geometry, durationMinutes: route.durationMinutes, distanceMeters: route.distanceMeters}]);
          }
        }
      } catch {
        if (!cancelled) {
          setError('Could not fetch navigation route');
        }
      } finally {
        if (!cancelled) {
          setNavLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navState, navDestination?.coordinates?.[0], navWaypoint?.coordinates?.[0], transportMode]);

  // ─── Navigation: fit bounds to show full route ───
  useEffect(() => {
    if (navState !== 'navigating' || navLegs.length === 0) {
      return;
    }
    const allCoords = navLegs.flatMap(l => l.geometry.coordinates);
    if (allCoords.length < 2) {
      return;
    }
    const lngs = allCoords.map(c => c[0]);
    const lats = allCoords.map(c => c[1]);
    setTimeout(() => {
      mapRef.current?.fitBounds(
        [Math.max(...lngs), Math.max(...lats)],
        [Math.min(...lngs), Math.min(...lats)],
        [80, 80, 200, 80],
      );
    }, 300);
  }, [navLegs, navState]);

  // ─── Navigation: handle start button ───
  const handleStartNavigation = useCallback(() => {
    startNavigation();
    modeSheetRef.current?.close();
  }, [startNavigation]);

  // ─── Navigation: handle navigate to destination ───
  const handleNavigateTo = useCallback(
    (place: SelectedPlace) => {
      startRouteSelection({name: place.name, coordinates: place.coordinates});
    },
    [startRouteSelection],
  );

  // ─── Navigation: handle restaurant selection ───
  const handleSelectRestaurant = useCallback(
    (restaurant: NavPoint) => {
      const userCoords: [number, number] = [location.longitude, location.latitude];
      insertWaypoint(restaurant, userCoords);
      hideHungrySheet();
      restaurantSheetRef.current?.close();
    },
    [location, insertWaypoint, hideHungrySheet],
  );

  // ─── Navigation: handle reroute from Milo ───
  const handleRerouteFromChat = useCallback(
    (wp: {name: string; coordinates: [number, number]}) => {
      if (navState !== 'navigating') {
        return;
      }
      const userCoords: [number, number] = [location.longitude, location.latitude];
      swapWaypoint({name: wp.name, coordinates: wp.coordinates}, userCoords);
    },
    [navState, location, swapWaypoint],
  );

  // ─── Navigation: stop ───
  const handleStopNavigation = useCallback(() => {
    stopNavigation();
  }, [stopNavigation]);

  // ─── Search logic (Search Box API /suggest) ───
  const performSearch = useCallback(async (text: string) => {
    if (!text.trim()) {
      setResults([]);
      setDropdownVisible(false);
      setSearching(false);
      return;
    }
    setSearching(true);
    try {
      const suggestions = await suggestPlaces(text, searchProximityRef.current);
      setResults(suggestions);
      setDropdownVisible(suggestions.length > 0);
    } catch {
      setResults([]);
    } finally {
      setSearching(false);
    }
  }, []);

  const onChangeText = useCallback(
    (text: string) => {
      setQuery(text);
      if (searchTimer.current) {
        clearTimeout(searchTimer.current);
      }
      if (!text.trim()) {
        setResults([]);
        setDropdownVisible(false);
        return;
      }
      searchTimer.current = setTimeout(() => performSearch(text), 350);
    },
    [performSearch],
  );

  const [retrieving, setRetrieving] = useState(false);

  const addPlace = useCallback(
    async (suggestion: SearchSuggestion) => {
      if (selectedPlaces.some(p => p.id === suggestion.mapbox_id)) {
        setQuery('');
        setResults([]);
        setDropdownVisible(false);
        Keyboard.dismiss();
        return;
      }

      setQuery('');
      setResults([]);
      setDropdownVisible(false);
      Keyboard.dismiss();
      setRetrieving(true);

      try {
        const place = await retrievePlace(suggestion.mapbox_id);
        setSelectedPlaces(prev => [
          ...prev,
          {
            id: place.id,
            name: place.name,
            coordinates: place.coordinates,
            address: place.address,
          },
        ]);
        mapRef.current?.flyTo(place.coordinates, 14);
      } catch {
        setError('Could not retrieve place details. Try again.');
      } finally {
        setRetrieving(false);
      }
    },
    [selectedPlaces],
  );

  const removePlace = useCallback((id: string) => {
    setSelectedPlaces(prev => prev.filter(p => p.id !== id));
  }, []);

  const addPlaceFromChat = useCallback(
    (place: SelectedPlace) => {
      if (selectedPlaces.some(p => p.id === place.id)) {
        return;
      }
      setSelectedPlaces(prev => [...prev, place]);
      mapRef.current?.flyTo(place.coordinates, 14);
    },
    [selectedPlaces],
  );

  const clearSearch = useCallback(() => {
    setQuery('');
    setResults([]);
    setDropdownVisible(false);
  }, []);

  // ─── Auto-fit selection markers ───
  useEffect(() => {
    if (mode !== 'selection' || selectedPlaces.length < 1) {
      return;
    }
    const lngs = selectedPlaces.map(p => p.coordinates[0]);
    const lats = selectedPlaces.map(p => p.coordinates[1]);
    mapRef.current?.fitBounds(
      [Math.max(...lngs), Math.max(...lats)],
      [Math.min(...lngs), Math.min(...lats)],
      [120, 80, 200, 80],
    );
  }, [selectedPlaces.length, mode, selectedPlaces]);

  // ─── Generate itinerary ───
  const handleGenerate = useCallback(async () => {
    if (selectedPlaces.length < 1) {
      return;
    }
    setGenerating(true);
    setError(null);
    setWarnings([]);
    try {
      const userCoords: [number, number] | undefined = hasRealGPS
        ? [location.longitude, location.latitude]
        : undefined;
      const response = await generateLocalItinerary(selectedPlaces, userCoords);
      setItinerary(response.itinerary);
      setWarnings(response.warnings);
      setActiveStopIndex(0);
      setMode('itinerary');
      await cacheItinerary(response.itinerary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate route');
    } finally {
      setGenerating(false);
    }
  }, [selectedPlaces, location, hasRealGPS]);

  // ─── Pull-to-refresh ───
  const handleRefresh = useCallback(async () => {
    if (selectedPlaces.length < 1) {
      return;
    }
    setRefreshing(true);
    try {
      const userCoords: [number, number] | undefined = hasRealGPS
        ? [location.longitude, location.latitude]
        : undefined;
      const response = await generateLocalItinerary(selectedPlaces, userCoords);
      setItinerary(response.itinerary);
      setWarnings(response.warnings);
      setActiveStopIndex(0);
      await cacheItinerary(response.itinerary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Refresh failed');
    } finally {
      setRefreshing(false);
    }
  }, [selectedPlaces, location, hasRealGPS]);

  // ─── Switch transport mode on a segment ───
  const switchSegmentMode = useCallback(
    async (segIndex: number, newMode: TravelMode) => {
      if (!itinerary) {
        return;
      }

      const segment =
        segIndex === -1 ? itinerary.initialRoute : itinerary.routes[segIndex];
      if (!segment || segment.mode === newMode) {
        return;
      }

      const cached = segment.alternatives?.[newMode];
      if (cached) {
        applyModeSwitch(segIndex, newMode, cached);
        return;
      }

      setLoadingModes(prev => ({...prev, [segIndex]: newMode}));
      try {
        const from =
          segIndex === -1 && itinerary.userLocation
            ? itinerary.userLocation
            : itinerary.stops[segIndex].coordinates;
        const to =
          segIndex === -1
            ? itinerary.stops[0].coordinates
            : itinerary.stops[segIndex + 1].coordinates;
        const result = await fetchDirections(from, to, newMode);
        applyModeSwitch(segIndex, newMode, result);
      } catch {
        setError(`Could not load ${newMode} route`);
      } finally {
        setLoadingModes(prev => ({...prev, [segIndex]: null}));
      }
    },
    [itinerary],
  );

  const applyModeSwitch = useCallback(
    (segIndex: number, newMode: TravelMode, option: RouteOption) => {
      setItinerary(prev => {
        if (!prev) {
          return prev;
        }

        if (segIndex === -1 && prev.initialRoute) {
          const old = prev.initialRoute;
          const alts = {...(old.alternatives || {})};
          if (!alts[old.mode]) {
            alts[old.mode] = {
              durationMinutes: old.durationMinutes,
              distanceMeters: old.distanceMeters,
              geometry: old.geometry,
            };
          }
          alts[newMode] = option;

          const updatedInitial: RouteSegment = {
            ...old,
            mode: newMode,
            durationMinutes: option.durationMinutes,
            distanceMeters: option.distanceMeters,
            geometry: option.geometry,
            alternatives: alts,
          };

          const totalDuration =
            prev.stops.reduce((s, stop) => s + stop.duration, 0) +
            prev.routes.reduce((s, r) => s + r.durationMinutes, 0) +
            updatedInitial.durationMinutes;

          return {...prev, initialRoute: updatedInitial, totalDuration};
        }

        const routes = [...prev.routes];
        const old = routes[segIndex];
        const alts = {...(old.alternatives || {})};
        if (!alts[old.mode]) {
          alts[old.mode] = {
            durationMinutes: old.durationMinutes,
            distanceMeters: old.distanceMeters,
            geometry: old.geometry,
          };
        }
        alts[newMode] = option;

        routes[segIndex] = {
          ...old,
          mode: newMode,
          durationMinutes: option.durationMinutes,
          distanceMeters: option.distanceMeters,
          geometry: option.geometry,
          alternatives: alts,
        };

        const totalDuration =
          prev.stops.reduce((s, stop) => s + stop.duration, 0) +
          routes.reduce((s, r) => s + r.durationMinutes, 0) +
          (prev.initialRoute?.durationMinutes ?? 0);

        return {...prev, routes, totalDuration};
      });
    },
    [],
  );

  // ─── Back to selection ───
  const handleBackToSelection = useCallback(() => {
    setMode('selection');
    setItinerary(null);
    setActiveStopIndex(0);
    setWarnings([]);
    setError(null);
  }, []);

  // ─── Marker press in itinerary mode ───
  const handleMarkerPress = useCallback((index: number) => {
    setActiveStopIndex(index);
  }, []);

  // ─── Itinerary list data ───
  const listData: ListItem[] = useMemo(() => {
    if (!itinerary) {
      return [];
    }
    const items: ListItem[] = [];

    if (itinerary.initialRoute) {
      items.push({
        type: 'segment',
        segment: itinerary.initialRoute,
        segmentIndex: -1,
        key: 'seg-initial',
      });
    }

    itinerary.stops.forEach((stop, index) => {
      items.push({type: 'stop', stop, key: `stop-${stop.id}`});
      const segment = itinerary.routes[index];
      if (segment) {
        items.push({
          type: 'segment',
          segment,
          segmentIndex: index,
          key: `seg-${segment.fromStopId}`,
        });
      }
    });
    return items;
  }, [itinerary]);

  const renderItineraryItem = useCallback(
    ({item}: {item: ListItem}) => {
      if (item.type === 'stop' && item.stop) {
        const idx = item.stop.order - 1;
        return (
          <ItineraryCard
            stop={item.stop}
            isActive={idx === activeStopIndex}
            onPress={() => setActiveStopIndex(idx)}
          />
        );
      }
      if (item.type === 'segment' && item.segment && item.segmentIndex != null) {
        const seg = item.segment;
        const segIdx = item.segmentIndex;
        const isInitial = segIdx === -1;
        return (
          <View style={styles.segRow}>
            <View style={styles.segLine} />
            <View style={styles.segContent}>
              {isInitial && (
                <Text style={styles.segLabel}>From your location</Text>
              )}
              <View style={styles.modeTabs}>
                {ALL_MODES.map(m => {
                  const isActive = seg.mode === m;
                  const isLoading = loadingModes[segIdx] === m;
                  const alt = seg.alternatives?.[m];
                  const dur = isActive
                    ? seg.durationMinutes
                    : alt?.durationMinutes;

                  return (
                    <TouchableOpacity
                      key={m}
                      style={[
                        styles.modeTab,
                        isActive && {backgroundColor: `${MODE_COLORS[m]}18`},
                      ]}
                      onPress={() => switchSegmentMode(segIdx, m)}
                      disabled={isActive || !!isLoading}
                      activeOpacity={0.7}>
                      {isLoading ? (
                        <ActivityIndicator
                          size={12}
                          color={MODE_COLORS[m]}
                        />
                      ) : (
                        <Ionicons
                          name={MODE_ICONS[m]}
                          size={14}
                          color={isActive ? MODE_COLORS[m] : '#9CA3AF'}
                        />
                      )}
                      {dur != null && (
                        <Text
                          style={[
                            styles.modeTabText,
                            {color: isActive ? MODE_COLORS[m] : '#9CA3AF'},
                          ]}>
                          {formatDuration(dur)}
                        </Text>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text style={styles.segDistance}>
                {formatDistance(seg.distanceMeters)}
              </Text>
            </View>
          </View>
        );
      }
      return null;
    },
    [activeStopIndex, loadingModes, switchSegmentMode],
  );

  const renderSearchResult = useCallback(
    ({item}: {item: SearchSuggestion}) => {
      const alreadyAdded = selectedPlaces.some(
        p => p.id === item.mapbox_id,
      );
      return (
        <TouchableOpacity
          style={styles.resultRow}
          onPress={() => addPlace(item)}
          activeOpacity={0.7}
          disabled={alreadyAdded || retrieving}>
          <View style={styles.resultPin}>
            <Ionicons name="location" size={14} color="#6B7280" />
          </View>
          <View style={styles.resultContent}>
            <View style={styles.resultNameRow}>
              <Text
                style={[styles.resultName, alreadyAdded && styles.resultAdded]}
                numberOfLines={1}>
                {item.name}
              </Text>
              {alreadyAdded && (
                <Ionicons name="checkmark-circle" size={16} color="#10B981" style={styles.resultAddedIcon} />
              )}
            </View>
            <Text style={styles.resultAddress} numberOfLines={1}>
              {item.address}
            </Text>
          </View>
        </TouchableOpacity>
      );
    },
    [addPlace, selectedPlaces, retrieving],
  );

  const topOffset = insets.top + 12;
  const visitedCount = geofence.visitedStopIds.size;
  const totalStops = itinerary?.stops.length ?? 0;

  return (
    <View style={[styles.root, isDark && styles.rootDark]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        translucent
        backgroundColor="transparent"
      />

      {/* Full-screen map */}
      {mapReady && (
        <MapContainer
          ref={mapRef}
          selectedPlaces={mode === 'selection' && navState === 'idle' ? selectedPlaces : []}
          itinerary={mode === 'itinerary' && navState === 'idle' ? itinerary : null}
          activeStopIndex={activeStopIndex}
          userLocation={hasRealGPS ? [location.longitude, location.latitude] : undefined}
          previewRoute={mode === 'selection' && navState === 'idle' ? previewRoute : null}
          onMarkerPress={handleMarkerPress}
          onLocationUpdate={onLocationUpdate}
          navLegs={navState === 'navigating' ? navLegs.map(leg => ({leg, mode: transportMode})) : undefined}
          navWaypoint={navState === 'navigating' && navWaypoint ? navWaypoint.coordinates : null}
          navDestination={navState !== 'idle' && navDestination ? navDestination.coordinates : null}
          followUser={navState === 'navigating'}
        />
      )}

      {/* Overlay */}
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        {/* Top bar */}
        <View
          style={[styles.topRow, {top: topOffset}]}
          pointerEvents="box-none">
          {/* Hamburger — opens drawer */}
          <TouchableOpacity
            style={[styles.fab, isDark && styles.fabDark]}
            onPress={() => navigation.openDrawer()}
            activeOpacity={0.8}>
            <Ionicons name="menu" size={22} color={isDark ? '#F9FAFB' : '#1F2937'} />
          </TouchableOpacity>

          {mode === 'selection' && (
            <View style={styles.searchWrapper}>
              <View style={[styles.searchBar, isDark && styles.searchBarDark]}>
                <Ionicons name="search" size={18} color={isDark ? '#9CA3AF' : '#6B7280'} style={styles.searchIcon} />
                <TextInput
                  style={[
                    styles.searchInput,
                    isDark && styles.searchInputDark,
                  ]}
                  placeholder="Search places nearby..."
                  placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                  value={query}
                  onChangeText={onChangeText}
                  onFocus={() => results.length > 0 && setDropdownVisible(true)}
                  returnKeyType="search"
                  autoCorrect={false}
                />
                {(searching || retrieving) && (
                  <ActivityIndicator size="small" color="#6B7280" />
                )}
                {query.length > 0 && !searching && !retrieving && (
                  <TouchableOpacity onPress={clearSearch} hitSlop={8}>
                    <Ionicons name="close-circle" size={20} color="#9CA3AF" />
                  </TouchableOpacity>
                )}
              </View>

              {dropdownVisible && (
                <View
                  style={[styles.dropdown, isDark && styles.dropdownDark]}>
                  <FlatList
                    data={results}
                    keyExtractor={item => item.mapbox_id}
                    renderItem={renderSearchResult}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                  />
                </View>
              )}
            </View>
          )}

          {mode === 'itinerary' && (
            <TouchableOpacity
              style={[styles.fab, isDark && styles.fabDark]}
              onPress={handleBackToSelection}
              activeOpacity={0.8}>
              <Ionicons name="arrow-back" size={22} color={isDark ? '#F9FAFB' : '#1F2937'} />
            </TouchableOpacity>
          )}
        </View>

        {/* Selection chips */}
        {mode === 'selection' && selectedPlaces.length > 0 && (
          <View
            style={[styles.chipsContainer, {top: topOffset + 56}]}
            pointerEvents="box-none">
            <View style={styles.chipsWrap}>
              {selectedPlaces.map((place, index) => (
                <View
                  key={place.id}
                  style={[styles.chip, isDark && styles.chipDark]}>
                  <View style={styles.chipNumber}>
                    <Text style={styles.chipNumberText}>{index + 1}</Text>
                  </View>
                  <Text
                    style={[styles.chipName, isDark && styles.chipNameDark]}
                    numberOfLines={1}>
                    {place.name}
                  </Text>
                  <TouchableOpacity
                    onPress={() => removePlace(place.id)}
                    hitSlop={{top: 8, bottom: 8, left: 4, right: 8}}>
                    <Ionicons name="close" size={16} color="#9CA3AF" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Navigate button (single destination, like Google Maps) */}
        {mode === 'selection' && selectedPlaces.length === 1 && navState === 'idle' && !chatVisible && (
          <View
            style={[styles.navigateContainer, {bottom: insets.bottom + 146}]}
            pointerEvents="box-none">
            <TouchableOpacity
              style={styles.navigateBtn}
              onPress={() => handleNavigateTo(selectedPlaces[0])}
              activeOpacity={0.85}>
              <Ionicons name="navigate" size={18} color="#FFFFFF" style={{marginRight: 8}} />
              <Text style={styles.navigateBtnText}>Directions</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Generate button */}
        {mode === 'selection' && selectedPlaces.length >= 1 && navState === 'idle' && !chatVisible && (
          <View
            style={[styles.generateContainer, {bottom: insets.bottom + 86}]}
            pointerEvents="box-none">
            <TouchableOpacity
              style={styles.generateBtn}
              onPress={handleGenerate}
              disabled={generating}
              activeOpacity={0.85}>
              {generating ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={styles.generateText}>
                  Generate Route ({selectedPlaces.length} {selectedPlaces.length === 1 ? 'place' : 'places'})
                </Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Progress indicator (itinerary mode) */}
        {mode === 'itinerary' && itinerary && (
          <View
            style={[styles.progressBar, {top: topOffset + 56}, isDark && styles.progressBarDark]}
            pointerEvents="none">
            <Text style={[styles.progressText, isDark && styles.progressTextDark]}>
              Stop {activeStopIndex + 1} of {totalStops}
              {visitedCount > 0 ? ` · ${visitedCount} visited` : ''}
            </Text>
            <View style={styles.progressDots}>
              {itinerary.stops.map((stop, i) => (
                <View
                  key={stop.id}
                  style={[
                    styles.progressDot,
                    i === activeStopIndex && styles.progressDotActive,
                    geofence.visitedStopIds.has(stop.id) &&
                      styles.progressDotVisited,
                  ]}
                />
              ))}
            </View>
            {itinerary.totalDuration > 0 && (
              <Text style={[styles.progressTime, isDark && styles.progressTimeDark]}>
                {formatDuration(itinerary.totalDuration)} total
              </Text>
            )}
          </View>
        )}

        {/* Geofence proximity badge */}
        {mode === 'itinerary' &&
          geofence.nearestStop &&
          geofence.distanceToNearest !== null &&
          geofence.distanceToNearest < 500 &&
          !geofence.currentStopId && (
            <View
              style={[
                styles.proximityBadge,
                {bottom: insets.bottom + 220},
              ]}>
              <View style={styles.proximityRow}>
                <Ionicons name="location" size={14} color="#FFFFFF" style={styles.proximityIcon} />
                <Text style={styles.proximityText}>
                  {Math.round(geofence.distanceToNearest)}m to {geofence.nearestStop.name}
                </Text>
              </View>
            </View>
          )}

        {/* ─── Navigation: stop button ─── */}
        {navState === 'navigating' && (
          <TouchableOpacity
            style={[styles.navStopBtn, {top: topOffset}, isDark && styles.navStopBtnDark]}
            onPress={handleStopNavigation}
            activeOpacity={0.85}>
            <Ionicons name="close" size={20} color="#EF4444" />
            <Text style={styles.navStopBtnText}>Exit</Text>
          </TouchableOpacity>
        )}

        {/* ─── Navigation: info bar ─── */}
        {navState === 'navigating' && navLegs.length > 0 && (
          <View
            style={[styles.navInfoBar, {top: topOffset + 56}, isDark && styles.navInfoBarDark]}>
            <Ionicons
              name={transportMode === 'walking' ? 'walk' : transportMode === 'driving' ? 'car' : 'train'}
              size={18}
              color="#3B82F6"
              style={{marginRight: 8}}
            />
            <Text style={[styles.navInfoText, isDark && styles.navInfoTextDark]}>
              {navWaypoint ? `${navWaypoint.name} → ` : ''}
              {navDestination?.name ?? 'Destination'}
            </Text>
            <Text style={styles.navInfoDuration}>
              {formatDuration(navLegs.reduce((s, l) => s + l.durationMinutes, 0))}
              {' · '}
              {formatDistance(navLegs.reduce((s, l) => s + l.distanceMeters, 0))}
            </Text>
          </View>
        )}

        {/* ─── Navigation: loading route ─── */}
        {navState === 'navigating' && isLoadingRoute && (
          <View style={[styles.navLoadingBadge, {top: topOffset + 56}]}>
            <ActivityIndicator size="small" color="#3B82F6" />
            <Text style={styles.navLoadingText}>Loading route...</Text>
          </View>
        )}

        {/* ─── Navigation: "Are you hungry?" FAB ─── */}
        {navState === 'navigating' && !hungrySheetVisible && !chatVisible && (
          <TouchableOpacity
            style={[styles.hungryFab, {bottom: insets.bottom + 88}, isDark && styles.hungryFabDark]}
            onPress={() => {
              showHungrySheet();
              restaurantSheetRef.current?.snapToIndex(0);
            }}
            activeOpacity={0.85}>
            <Text style={styles.hungryFabEmoji}>🍕</Text>
            <Text style={[styles.hungryFabText, isDark && styles.hungryFabTextDark]}>Hungry?</Text>
          </TouchableOpacity>
        )}

        {/* ─── Center on my location (Uber-style) ─── */}
        <TouchableOpacity
          style={[styles.locationFab, {bottom: insets.bottom + 88}, isDark && styles.locationFabDark]}
          onPress={() => {
            const coords: [number, number] = [location.longitude, location.latitude];
            if (Number.isFinite(coords[0]) && Number.isFinite(coords[1])) {
              mapRef.current?.flyTo(coords, 15);
            }
          }}
          activeOpacity={0.85}
          accessibilityLabel="Center map on my location">
          <Ionicons name="locate" size={22} color={isDark ? '#F9FAFB' : '#1F2937'} />
        </TouchableOpacity>

        {/* ─── AI Chat Trigger Button ─── */}
        {!chatVisible && (
          <View
            style={[styles.chatTriggerContainer, {bottom: insets.bottom + 24}]}
            pointerEvents="box-none">
            <TouchableOpacity
              style={[styles.chatTrigger, isDark && styles.chatTriggerDark]}
              onPress={() => setChatVisible(true)}
              activeOpacity={0.85}>
              <View style={styles.chatTriggerDot} />
              <Text style={[styles.chatTriggerText, isDark && styles.chatTriggerTextDark]}>
                Ask Milo
              </Text>
              <Ionicons name="chevron-up" size={18} color="#3B82F6" style={styles.chatTriggerArrow} />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Bottom sheet — itinerary mode */}
      {mode === 'itinerary' && itinerary && !chatVisible && navState === 'idle' && (
        <BottomSheet
          ref={sheetRef}
          index={1}
          snapPoints={snapPoints}
          backgroundStyle={[
            styles.sheetBg,
            isDark && styles.sheetBgDark,
          ]}
          handleIndicatorStyle={styles.sheetHandle}
          enablePanDownToClose={false}>
          <View style={styles.sheetHeader}>
            <View>
              <Text style={[styles.sheetCity, isDark && styles.sheetCityDark]}>
                {itinerary.city}
              </Text>
              <Text style={styles.sheetMeta}>
                {itinerary.stops.length} stops ·{' '}
                {formatDuration(itinerary.totalDuration)}
              </Text>
            </View>
          </View>

          <BottomSheetFlatList
            data={listData}
            keyExtractor={(item: ListItem) => item.key}
            renderItem={renderItineraryItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor="#3B82F6"
              />
            }
          />
        </BottomSheet>
      )}

      {/* ─── Mode Selection Bottom Sheet ─── */}
      {navState === 'selecting_route' && navDestination && (
        <BottomSheet
          ref={modeSheetRef}
          index={0}
          snapPoints={modeSnapPoints}
          backgroundStyle={[styles.sheetBg, isDark && styles.sheetBgDark]}
          handleIndicatorStyle={styles.sheetHandle}
          enablePanDownToClose
          onClose={stopNavigation}>
          <View style={styles.modeSheetContent}>
            <Text style={[styles.modeSheetTitle, isDark && {color: '#F9FAFB'}]}>
              Get directions to
            </Text>
            <Text style={[styles.modeSheetDest, isDark && {color: '#9CA3AF'}]}>
              {navDestination.name}
            </Text>

            <View style={styles.modeOptionsRow}>
              {(['walking', 'driving', 'transit'] as NavTransportMode[]).map(m => {
                const isActive = transportMode === m;
                const icon = m === 'walking' ? 'walk' : m === 'driving' ? 'car' : 'train';
                const label = m === 'walking' ? 'Walk' : m === 'driving' ? 'Drive' : 'Transit';
                const dur = estimatedDurations[m];
                return (
                  <TouchableOpacity
                    key={m}
                    style={[
                      styles.modeOption,
                      isActive && styles.modeOptionActive,
                      isDark && !isActive && styles.modeOptionDark,
                    ]}
                    onPress={() => selectMode(m)}
                    activeOpacity={0.7}>
                    <Ionicons
                      name={icon}
                      size={24}
                      color={isActive ? '#FFFFFF' : isDark ? '#9CA3AF' : '#6B7280'}
                    />
                    <Text
                      style={[
                        styles.modeOptionLabel,
                        isActive && styles.modeOptionLabelActive,
                        isDark && !isActive && {color: '#9CA3AF'},
                      ]}>
                      {label}
                    </Text>
                    {dur != null && (
                      <Text
                        style={[
                          styles.modeOptionDur,
                          isActive && styles.modeOptionDurActive,
                        ]}>
                        {formatDuration(dur)}
                      </Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={styles.startNavBtn}
              onPress={handleStartNavigation}
              activeOpacity={0.85}>
              <Ionicons name="navigate" size={18} color="#FFFFFF" style={{marginRight: 8}} />
              <Text style={styles.startNavBtnText}>Start</Text>
            </TouchableOpacity>
          </View>
        </BottomSheet>
      )}

      {/* ─── Restaurant Picker Bottom Sheet ─── */}
      {navState === 'navigating' && hungrySheetVisible && (
        <BottomSheet
          ref={restaurantSheetRef}
          index={0}
          snapPoints={restaurantSnapPoints}
          backgroundStyle={[styles.sheetBg, isDark && styles.sheetBgDark]}
          handleIndicatorStyle={styles.sheetHandle}
          enablePanDownToClose
          onClose={hideHungrySheet}>
          <View style={styles.restaurantSheetContent}>
            <Text style={[styles.restaurantSheetTitle, isDark && {color: '#F9FAFB'}]}>
              🍽  Nearby Restaurants
            </Text>
            <Text style={[styles.restaurantSheetSub, isDark && {color: '#9CA3AF'}]}>
              We'll reroute you through the restaurant
            </Text>
            {DUMMY_RESTAURANTS.map(r => (
              <TouchableOpacity
                key={r.name}
                style={[styles.restaurantRow, isDark && styles.restaurantRowDark]}
                onPress={() => handleSelectRestaurant(r)}
                activeOpacity={0.7}>
                <View style={styles.restaurantIcon}>
                  <Text style={{fontSize: 20}}>🍴</Text>
                </View>
                <View style={styles.restaurantInfo}>
                  <Text style={[styles.restaurantName, isDark && {color: '#F9FAFB'}]}>
                    {r.name}
                  </Text>
                  <Text style={styles.restaurantRating}>⭐ 4.{5 + Math.floor(Math.random() * 5)} · Highly rated</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
              </TouchableOpacity>
            ))}
          </View>
        </BottomSheet>
      )}

      {/* Generating overlay */}
      {generating && (
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#3B82F6" />
            <Text style={styles.loadingText}>
              Generating your optimal route...
            </Text>
            <Text style={styles.loadingSubtext}>
              AI is planning, Mapbox is verifying
            </Text>
          </View>
        </View>
      )}

      {/* Error banner */}
      {error && (
        <ErrorBanner
          message={error}
          onDismiss={() => setError(null)}
          onRetry={handleGenerate}
        />
      )}

      {/* Cached itinerary banner */}
      {cachedBanner && (
        <View style={[styles.cacheBanner, {top: insets.top + 60}]}>
          <Text style={styles.cacheBannerText}>{cachedBanner}</Text>
        </View>
      )}

      {/* AI Chat Overlay */}
      <AIChatOverlay
        visible={chatVisible}
        onClose={() => setChatVisible(false)}
        selectedPlaces={selectedPlaces}
        onAddPlace={addPlaceFromChat}
        onRemovePlace={removePlace}
        onGenerateRoute={() => {
          setChatVisible(false);
          setTimeout(() => handleGenerate(), 400);
        }}
        isNavigating={navState === 'navigating'}
        onRerouteRequested={handleRerouteFromChat}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#FFFFFF'},
  rootDark: {backgroundColor: '#111827'},

  // Top bar
  topRow: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    zIndex: 20,
  },
  searchIcon: {marginRight: 8},
  fab: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 5,
    marginRight: 10,
  },
  fabDark: {backgroundColor: '#1F2937'},

  // Search
  searchWrapper: {flex: 1, zIndex: 30},
  searchBar: {
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 5,
  },
  searchBarDark: {backgroundColor: '#1F2937'},
  searchInput: {flex: 1, fontSize: 15, color: '#1F2937', paddingVertical: 0},
  searchInputDark: {color: '#F9FAFB'},
  resultNameRow: {flex: 1, flexDirection: 'row', alignItems: 'center'},
  resultAddedIcon: {marginLeft: 6},

  dropdown: {
    marginTop: 6,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 8,
    overflow: 'hidden',
    maxHeight: 280,
  },
  dropdownDark: {backgroundColor: '#1F2937'},
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#F3F4F6',
  },
  resultPin: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FEF2F2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  resultContent: {flex: 1},
  resultName: {fontSize: 14, fontWeight: '600', color: '#1F2937'},
  resultAdded: {color: '#10B981'},
  resultAddress: {fontSize: 12, color: '#6B7280', marginTop: 1},

  // Chips
  chipsContainer: {position: 'absolute', left: 0, right: 0, zIndex: 15},
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    paddingVertical: 4,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingLeft: 4,
    paddingRight: 10,
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
  },
  chipDark: {backgroundColor: '#1F2937'},
  chipNumber: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
  },
  chipNumberText: {color: '#FFFFFF', fontSize: 11, fontWeight: '800'},
  chipName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1F2937',
    maxWidth: 140,
    marginRight: 6,
  },
  chipNameDark: {color: '#F9FAFB'},

  // Generate button
  generateContainer: {
    position: 'absolute',
    left: 24,
    right: 24,
    alignItems: 'center',
  },
  generateBtn: {
    backgroundColor: '#3B82F6',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 32,
    width: '100%',
    alignItems: 'center',
    shadowColor: '#3B82F6',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  generateText: {color: '#FFFFFF', fontSize: 16, fontWeight: '700'},

  // Progress bar
  progressBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  progressBarDark: {backgroundColor: '#1F2937'},
  progressText: {fontSize: 13, fontWeight: '600', color: '#1F2937'},
  progressTextDark: {color: '#F9FAFB'},
  progressDots: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 10,
    flex: 1,
    gap: 4,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E5E7EB',
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
  },
  progressDotActive: {
    backgroundColor: '#3B82F6',
    borderColor: '#3B82F6',
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  progressDotVisited: {backgroundColor: '#10B981', borderColor: '#10B981'},
  progressTime: {fontSize: 12, color: '#6B7280', marginLeft: 8},
  progressTimeDark: {color: '#9CA3AF'},

  // Proximity badge
  proximityBadge: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: '#1F2937',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  proximityRow: {flexDirection: 'row', alignItems: 'center'},
  proximityIcon: {marginRight: 6},
  proximityText: {color: '#FFFFFF', fontSize: 13, fontWeight: '600'},

  // Center on my location (Uber-style FAB)
  locationFab: {
    position: 'absolute',
    right: 20,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 24,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  locationFabDark: {backgroundColor: '#1F2937'},

  // AI Chat trigger
  chatTriggerContainer: {
    position: 'absolute',
    alignSelf: 'center',
    zIndex: 25,
  },
  chatTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 20,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  chatTriggerDark: {backgroundColor: '#1F2937'},
  chatTriggerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
    marginRight: 10,
  },
  chatTriggerText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1F2937',
    marginRight: 8,
  },
  chatTriggerTextDark: {color: '#F9FAFB'},
  chatTriggerArrow: {marginLeft: 4},

  // Bottom sheet
  sheetBg: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: -4},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 8,
  },
  sheetBgDark: {backgroundColor: '#111827'},
  sheetHandle: {backgroundColor: '#D1D5DB', width: 40, height: 4, borderRadius: 2},
  sheetHeader: {
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  sheetCity: {fontSize: 22, fontWeight: '700', color: '#1F2937'},
  sheetCityDark: {color: '#F9FAFB'},
  sheetMeta: {fontSize: 14, color: '#6B7280', marginTop: 2},
  listContent: {paddingBottom: 40, paddingTop: 8},

  // Segment row
  segRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 30,
    marginVertical: 6,
    marginHorizontal: 16,
  },
  segLine: {
    width: 2,
    height: 36,
    backgroundColor: '#E5E7EB',
    borderRadius: 1,
    marginRight: 12,
  },
  segContent: {flex: 1},
  segLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#3B82F6',
    marginBottom: 4,
  },
  modeTabs: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  modeTab: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 5,
    gap: 4,
  },
  modeTabText: {
    fontSize: 11,
    fontWeight: '600',
  },
  segDistance: {
    fontSize: 10,
    color: '#9CA3AF',
    marginTop: 2,
    marginLeft: 8,
  },

  // Loading overlay
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 50,
  },
  loadingBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    width: 280,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 16,
    textAlign: 'center',
  },
  loadingSubtext: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 6,
    textAlign: 'center',
  },

  // Cache banner
  cacheBanner: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: '#FEF3C7',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    zIndex: 30,
  },
  cacheBannerText: {fontSize: 12, fontWeight: '600', color: '#92400E'},

  // Navigate button
  navigateContainer: {
    position: 'absolute',
    left: 24,
    right: 24,
    alignItems: 'center',
  },
  navigateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 24,
    width: '100%',
    shadowColor: '#10B981',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  navigateBtnText: {color: '#FFFFFF', fontSize: 16, fontWeight: '700'},

  // Navigation stop button
  navStopBtn: {
    position: 'absolute',
    left: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingVertical: 10,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 5,
    zIndex: 20,
  },
  navStopBtnDark: {backgroundColor: '#1F2937'},
  navStopBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#EF4444',
    marginLeft: 6,
  },

  // Navigation info bar
  navInfoBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  navInfoBarDark: {backgroundColor: '#1F2937'},
  navInfoText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
    marginRight: 8,
  },
  navInfoTextDark: {color: '#F9FAFB'},
  navInfoDuration: {fontSize: 12, color: '#6B7280', fontWeight: '600'},

  // Navigation loading badge
  navLoadingBadge: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1F2937',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  navLoadingText: {color: '#FFFFFF', fontSize: 13, fontWeight: '600', marginLeft: 8},

  // Hungry FAB
  hungryFab: {
    position: 'absolute',
    left: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 18,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    zIndex: 24,
  },
  hungryFabDark: {backgroundColor: '#1F2937'},
  hungryFabEmoji: {fontSize: 20, marginRight: 8},
  hungryFabText: {fontSize: 15, fontWeight: '700', color: '#1F2937'},
  hungryFabTextDark: {color: '#F9FAFB'},

  // Mode selection bottom sheet
  modeSheetContent: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 24,
  },
  modeSheetTitle: {fontSize: 18, fontWeight: '700', color: '#1F2937'},
  modeSheetDest: {fontSize: 14, color: '#6B7280', marginTop: 4, marginBottom: 20},
  modeOptionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 20,
  },
  modeOption: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    gap: 6,
  },
  modeOptionActive: {backgroundColor: '#3B82F6'},
  modeOptionDark: {backgroundColor: '#1F2937'},
  modeOptionLabel: {fontSize: 13, fontWeight: '600', color: '#6B7280'},
  modeOptionLabelActive: {color: '#FFFFFF'},
  modeOptionDur: {fontSize: 12, fontWeight: '700', color: '#9CA3AF'},
  modeOptionDurActive: {color: 'rgba(255,255,255,0.85)'},
  startNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3B82F6',
    borderRadius: 16,
    paddingVertical: 16,
    shadowColor: '#3B82F6',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  startNavBtnText: {color: '#FFFFFF', fontSize: 16, fontWeight: '700'},

  // Restaurant picker bottom sheet
  restaurantSheetContent: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 24,
  },
  restaurantSheetTitle: {fontSize: 18, fontWeight: '700', color: '#1F2937'},
  restaurantSheetSub: {fontSize: 13, color: '#6B7280', marginTop: 4, marginBottom: 16},
  restaurantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  restaurantRowDark: {backgroundColor: '#1F2937'},
  restaurantIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FEF3C7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  restaurantInfo: {flex: 1},
  restaurantName: {fontSize: 15, fontWeight: '600', color: '#1F2937'},
  restaurantRating: {fontSize: 12, color: '#6B7280', marginTop: 2},
});
