/**
 * StopsSheet — bottom sheet showing selected stops.
 *
 * Button states:
 *  • !hasGenerated && !isRouting  → "Generate Route"   (first time only)
 *  • isRouting                    → spinner inside whichever button is current
 *  • hasGenerated && route ready  → "Start Trip" (green)
 *  • hasGenerated && isRouting    → "Start Trip" with spinner (re-computing, never reverts)
 */
import React, {useMemo} from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {Theme} from '../../config/theme';
import useAppColors from '../../hooks/useAppColors';
import {TRAVEL_MODES} from '../../config/constants';
import type {TravelMode} from '../../config/constants';
import type {Place} from '../../models/Location';
import type {ComputedRoute} from '../../models/Route';
import {formatDuration, formatDistance} from '../../services/routing';
import useSavedPlacesStore from '../../store/useSavedPlacesStore';
import useSettingsStore from '../../store/useSettingsStore';

interface Props {
  places: Place[];
  travelMode: TravelMode;
  route: ComputedRoute | null;
  isRouting: boolean;
  routeError: string | null;
  /** True once routes have been computed at least once for the current stops. */
  hasGenerated: boolean;
  onRemovePlace: (id: string) => void;
  onSetTravelMode: (mode: TravelMode) => void;
  onGenerateRoute: () => void;
  onStartTrip: () => void;
  onClearAll: () => void;
  /** Called with the sheet's rendered height so the parent can position buttons above it. */
  onLayout?: (height: number) => void;
}

export default function StopsSheet({
  places,
  travelMode,
  route,
  isRouting,
  routeError,
  hasGenerated,
  onRemovePlace,
  onSetTravelMode,
  onGenerateRoute,
  onStartTrip,
  onClearAll,
  onLayout,
}: Props) {
  const insets = useSafeAreaInsets();
  const C = useAppColors();
  const distanceUnit = useSettingsStore((s) => s.distanceUnit);

  /* Saved places — heart toggle */
  const savedPlaces = useSavedPlacesStore((s) => s.places);
  const savePlace = useSavedPlacesStore((s) => s.savePlace);
  const unsavePlace = useSavedPlacesStore((s) => s.removePlace);
  const savedIds = useMemo(() => new Set(savedPlaces.map((p) => p.id)), [savedPlaces]);

  if (places.length === 0) return null;

  // True only when the route is fully ready and not currently recomputing
  const routeReady = !!route && !isRouting;
  // Once generated, always show the Start Trip button (even while loading the next mode)
  const showStartTrip = hasGenerated;

  return (
    <View
      style={[styles.container, {backgroundColor: C.sheet, paddingBottom: insets.bottom + Theme.space.sm}]}
      onLayout={(e) => onLayout?.(e.nativeEvent.layout.height)}>
      {/* Drag handle */}
      <View style={styles.handleRow}>
        <View style={[styles.handle, {backgroundColor: C.border}]} />
      </View>

      {/* Travel mode selector — only after route has been generated */}
      {hasGenerated && (
        <View style={styles.modesRow}>
          {TRAVEL_MODES.map((m) => (
            <TouchableOpacity
              key={m.key}
              style={[styles.modeBtn, {backgroundColor: C.card}, travelMode === m.key && styles.modeBtnActive]}
              onPress={() => onSetTravelMode(m.key)}
              activeOpacity={0.7}>
              <Ionicons
                name={m.icon}
                size={16}
                color={travelMode === m.key ? '#FFF' : C.textSecondary}
              />
              <Text style={[styles.modeLbl, {color: C.textSecondary}, travelMode === m.key && styles.modeLblActive]}>
                {m.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Stops list */}
      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {places.map((place, idx) => (
          <View key={place.id} style={[styles.stopRow, {borderBottomColor: C.divider}]}>
            <View style={styles.stopIndex}>
              <Text style={styles.stopIndexTxt}>{idx + 1}</Text>
            </View>
            <View style={styles.stopInfo}>
              <Text style={[styles.stopName, {color: C.text}]} numberOfLines={1}>{place.name}</Text>
              <Text style={[styles.stopAddr, {color: C.textSecondary}]} numberOfLines={1}>{place.address}</Text>
            </View>
            <TouchableOpacity
              onPress={() =>
                savedIds.has(place.id)
                  ? unsavePlace(place.id)
                  : savePlace({id: place.id, name: place.name, address: place.address, coordinates: place.coordinates})
              }
              hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
              style={{marginRight: 6}}>
              <Ionicons
                name={savedIds.has(place.id) ? 'heart' : 'heart-outline'}
                size={18}
                color={savedIds.has(place.id) ? '#EF4444' : C.textMuted}
              />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onRemovePlace(place.id)}
              hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
              <Ionicons name="close" size={18} color={C.textMuted} />
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>

      {/* Route summary — distance · duration, shown when route is ready */}
      {routeReady && (
        <View style={styles.routeSummary}>
          <Ionicons name="checkmark-circle" size={16} color="#22c55e" />
          <Text style={styles.summaryText}>
            {formatDistance(route!.totalDistanceMeters, distanceUnit)} · {formatDuration(route!.totalDurationSeconds)}
          </Text>
        </View>
      )}

      {/* Show a subtle "computing…" line while re-routing after first gen */}
      {hasGenerated && isRouting && (
        <View style={styles.routeSummary}>
          <ActivityIndicator size="small" color={Theme.primary} />
          <Text style={[styles.computingText, {color: C.textSecondary}]}>Computing route…</Text>
        </View>
      )}

      {/* Error */}
      {routeError && (
        <Text style={styles.errorText}>{routeError}</Text>
      )}

      {/* Action buttons */}
      <View style={styles.actions}>
        <TouchableOpacity style={[styles.clearBtn, {backgroundColor: C.card}]} onPress={onClearAll} activeOpacity={0.7}>
          <Text style={[styles.clearTxt, {color: C.textSecondary}]}>Clear All</Text>
        </TouchableOpacity>

        {showStartTrip ? (
          /* ── Start Trip ── */
          <TouchableOpacity
            style={[styles.startBtn, isRouting && styles.startBtnBusy]}
            onPress={onStartTrip}
            disabled={isRouting}
            activeOpacity={0.8}>
            {isRouting ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <Ionicons name="navigate" size={18} color="#FFF" />
            )}
            <Text style={styles.startTxt}>Start Trip</Text>
          </TouchableOpacity>
        ) : (
          /* ── Generate Route ── */
          <TouchableOpacity
            style={[styles.generateBtn, (isRouting || places.length < 1) && styles.btnDisabled]}
            onPress={onGenerateRoute}
            disabled={isRouting || places.length < 1}
            activeOpacity={0.7}>
            {isRouting ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <>
                <Ionicons name="map" size={18} color="#FFF" />
                <Text style={styles.generateTxt}>Generate Route</Text>
              </>
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Theme.bg,
    borderTopLeftRadius: Theme.radius.xl,
    borderTopRightRadius: Theme.radius.xl,
    paddingHorizontal: Theme.space.md,
    maxHeight: '50%',
    ...Platform.select({
      ios: {shadowColor: '#000', shadowOffset: {width: 0, height: -3}, shadowOpacity: 0.12, shadowRadius: 8},
      android: {elevation: 10},
    }),
  },
  handleRow: {alignItems: 'center', paddingVertical: Theme.space.sm},
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Theme.border,
  },
  modesRow: {
    flexDirection: 'row',
    gap: Theme.space.xs ?? 4,
    marginBottom: Theme.space.sm,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Theme.radius.sm,
    backgroundColor: Theme.card,
    alignItems: 'center',
    gap: 3,
  },
  modeBtnActive: {
    backgroundColor: Theme.primary,
  },
  modeLbl: {fontSize: 10, fontWeight: '600', color: Theme.textSecondary},
  modeLblActive: {color: '#FFF'},
  list: {maxHeight: 160},
  stopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Theme.space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Theme.divider,
  },
  stopIndex: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Theme.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Theme.space.sm,
  },
  stopIndexTxt: {color: '#FFF', fontSize: Theme.font.xs, fontWeight: '800'},
  stopInfo: {flex: 1, marginRight: Theme.space.sm},
  stopName: {fontSize: Theme.font.md, fontWeight: '600', color: Theme.text},
  stopAddr: {fontSize: Theme.font.xs, color: Theme.textSecondary, marginTop: 1},
  routeSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Theme.space.sm,
    gap: 6,
  },
  summaryIcon: {},
  summaryText: {
    fontSize: Theme.font.md,
    fontWeight: '700',
    color: Theme.success ?? '#22c55e',
  },
  errorText: {
    fontSize: Theme.font.sm,
    color: Theme.error,
    textAlign: 'center',
    marginBottom: Theme.space.xs,
  },
  actions: {
    flexDirection: 'row',
    gap: Theme.space.sm,
    marginTop: Theme.space.xs,
  },
  clearBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearTxt: {fontSize: Theme.font.md, fontWeight: '600', color: Theme.textSecondary},
  generateBtn: {
    flex: 2,
    flexDirection: 'row',
    paddingVertical: 14,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  startBtn: {
    flex: 2,
    flexDirection: 'row',
    paddingVertical: 14,
    borderRadius: Theme.radius.md,
    backgroundColor: '#22c55e',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  startBtnBusy: {opacity: 0.75},
  btnDisabled: {opacity: 0.5},
  generateTxt: {fontSize: Theme.font.md, fontWeight: '700', color: '#FFF'},
  startTxt: {fontSize: Theme.font.md, fontWeight: '700', color: '#FFF'},
  computingText: {
    fontSize: Theme.font.sm,
    fontWeight: '500',
    color: Theme.textSecondary,
    marginLeft: 6,
  },
});
