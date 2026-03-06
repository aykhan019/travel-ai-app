import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  RefreshControl,
  ScrollView,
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
  RouteSegment,
  TravelMode,
} from '../types/itinerary';
import {
  suggestPlaces,
  retrievePlace,
  type SearchSuggestion,
} from '../services/geocoding';
import {
  generateItinerary,
  fetchWithRetry,
  cacheItinerary,
  getCachedItinerary,
} from '../services/api';
import {formatDuration, formatDistance} from '../utils/time';
import useLocation from '../hooks/useLocation';
import useGeofence from '../hooks/useGeofence';
import ItineraryCard from '../components/itinerary/ItineraryCard';
import ErrorBanner from '../components/common/ErrorBanner';
import AIChatOverlay from '../components/chat/AIChatOverlay';

type MainMapScreenProps = DrawerScreenProps<DrawerParamList, 'MainMap'>;

type ScreenMode = 'selection' | 'itinerary';

const TRAVEL_ICONS: Record<TravelMode, string> = {walk: '🚶', transit: '🚇'};

interface ListItem {
  type: 'stop' | 'segment';
  stop?: ItineraryStop;
  segment?: RouteSegment;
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
  const [warnings, setWarnings] = useState<string[]>([]);
  const [cachedBanner, setCachedBanner] = useState<string | null>(null);

  // Location + geofencing
  const {location, onLocationUpdate} = useLocation();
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

  // ─── Mapbox init ───
  useEffect(() => {
    const token = Config.MAPBOX_PUBLIC_TOKEN;
    if (token && token !== 'pk.your_token_here') {
      try {
        Mapbox.setAccessToken(token);
        setMapReady(true);
      } catch {}
    }
  }, []);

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

  // ─── Fly to active stop ───
  useEffect(() => {
    if (!itinerary || mode !== 'itinerary') {
      return;
    }
    const stop = itinerary.stops[activeStopIndex];
    if (stop) {
      mapRef.current?.flyTo(stop.coordinates, 15);
    }
  }, [activeStopIndex, itinerary, mode]);

  // ─── Fit all stops when itinerary loads ───
  useEffect(() => {
    if (!itinerary || mode !== 'itinerary') {
      return;
    }
    const lngs = itinerary.stops.map(s => s.coordinates[0]);
    const lats = itinerary.stops.map(s => s.coordinates[1]);
    setTimeout(() => {
      mapRef.current?.fitBounds(
        [Math.max(...lngs), Math.max(...lats)],
        [Math.min(...lngs), Math.min(...lats)],
        [80, 80, 320, 80],
      );
    }, 300);
  }, [itinerary, mode]);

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
      const suggestions = await suggestPlaces(text);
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

  const clearSearch = useCallback(() => {
    setQuery('');
    setResults([]);
    setDropdownVisible(false);
  }, []);

  // ─── Auto-fit selection markers ───
  useEffect(() => {
    if (mode !== 'selection' || selectedPlaces.length < 2) {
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
    if (selectedPlaces.length < 2) {
      return;
    }
    setGenerating(true);
    setError(null);
    setWarnings([]);
    try {
      const response = await fetchWithRetry(
        () => generateItinerary(selectedPlaces),
        3,
      );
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
  }, [selectedPlaces]);

  // ─── Pull-to-refresh ───
  const handleRefresh = useCallback(async () => {
    if (selectedPlaces.length < 2) {
      return;
    }
    setRefreshing(true);
    try {
      const response = await fetchWithRetry(
        () => generateItinerary(selectedPlaces),
        2,
      );
      setItinerary(response.itinerary);
      setWarnings(response.warnings);
      setActiveStopIndex(0);
      await cacheItinerary(response.itinerary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Refresh failed');
    } finally {
      setRefreshing(false);
    }
  }, [selectedPlaces]);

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
    itinerary.stops.forEach((stop, index) => {
      items.push({type: 'stop', stop, key: `stop-${stop.id}`});
      const segment = itinerary.routes[index];
      if (segment) {
        items.push({
          type: 'segment',
          segment,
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
      if (item.type === 'segment' && item.segment) {
        const seg = item.segment;
        return (
          <View style={styles.segRow}>
            <View style={styles.segLine} />
            <View style={styles.segBadge}>
              <Text style={styles.segIcon}>{TRAVEL_ICONS[seg.mode]}</Text>
              <Text style={styles.segText}>
                {formatDuration(seg.durationMinutes)} ·{' '}
                {formatDistance(seg.distanceMeters)} {seg.mode}
              </Text>
            </View>
          </View>
        );
      }
      return null;
    },
    [activeStopIndex],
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
            <Text style={styles.resultPinIcon}>📍</Text>
          </View>
          <View style={styles.resultContent}>
            <Text
              style={[styles.resultName, alreadyAdded && styles.resultAdded]}
              numberOfLines={1}>
              {item.name}
              {alreadyAdded ? '  ✓ Added' : ''}
            </Text>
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
          selectedPlaces={mode === 'selection' ? selectedPlaces : []}
          itinerary={mode === 'itinerary' ? itinerary : null}
          activeStopIndex={activeStopIndex}
          onMarkerPress={handleMarkerPress}
          onLocationUpdate={onLocationUpdate}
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
            <Text style={[styles.fabIcon, isDark && styles.fabIconDark]}>
              ☰
            </Text>
          </TouchableOpacity>

          {mode === 'selection' && (
            <View style={styles.searchWrapper}>
              <View style={[styles.searchBar, isDark && styles.searchBarDark]}>
                <Text style={styles.searchIcon}>🔍</Text>
                <TextInput
                  style={[
                    styles.searchInput,
                    isDark && styles.searchInputDark,
                  ]}
                  placeholder="Search places in Paris..."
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
                  <TouchableOpacity onPress={clearSearch}>
                    <Text style={styles.clearBtn}>✕</Text>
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
              <Text style={[styles.fabIcon, isDark && styles.fabIconDark]}>
                ←
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Selection chips */}
        {mode === 'selection' && selectedPlaces.length > 0 && (
          <View
            style={[styles.chipsContainer, {top: topOffset + 56}]}
            pointerEvents="box-none">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsScroll}
              keyboardShouldPersistTaps="handled">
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
                    <Text style={styles.chipRemove}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Generate button */}
        {mode === 'selection' && selectedPlaces.length >= 2 && !chatVisible && (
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
                  Generate Route ({selectedPlaces.length} places)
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
              <Text style={styles.proximityText}>
                📍 {Math.round(geofence.distanceToNearest)}m to{' '}
                {geofence.nearestStop.name}
              </Text>
            </View>
          )}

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
                Chat with AI
              </Text>
              <Text style={styles.chatTriggerArrow}>↑</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Bottom sheet — itinerary mode */}
      {mode === 'itinerary' && itinerary && !chatVisible && (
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
  fabIcon: {fontSize: 20, color: '#1F2937'},
  fabIconDark: {color: '#F9FAFB'},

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
  searchIcon: {fontSize: 14, marginRight: 8},
  searchInput: {flex: 1, fontSize: 15, color: '#1F2937', paddingVertical: 0},
  searchInputDark: {color: '#F9FAFB'},
  clearBtn: {fontSize: 14, color: '#9CA3AF', padding: 4},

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
  resultPinIcon: {fontSize: 14},
  resultContent: {flex: 1},
  resultName: {fontSize: 14, fontWeight: '600', color: '#1F2937'},
  resultAdded: {color: '#10B981'},
  resultAddress: {fontSize: 12, color: '#6B7280', marginTop: 1},

  // Chips
  chipsContainer: {position: 'absolute', left: 0, right: 0, zIndex: 15},
  chipsScroll: {paddingHorizontal: 16, paddingVertical: 4},
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingLeft: 4,
    paddingRight: 10,
    paddingVertical: 6,
    marginRight: 8,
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
  chipRemove: {fontSize: 12, color: '#9CA3AF', fontWeight: '700'},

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
  },
  proximityText: {color: '#FFFFFF', fontSize: 13, fontWeight: '600'},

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
  chatTriggerArrow: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3B82F6',
  },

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
    marginVertical: 4,
    marginHorizontal: 16,
  },
  segLine: {
    width: 2,
    height: 28,
    backgroundColor: '#E5E7EB',
    borderRadius: 1,
    marginRight: 14,
  },
  segBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  segIcon: {fontSize: 14, marginRight: 6},
  segText: {fontSize: 12, color: '#6B7280'},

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
});
