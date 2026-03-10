/**
 * StopsSheet — bottom sheet showing selected stops with Generate Route button.
 * Repurposed from ItinerarySheet.tsx.
 */
import React from 'react';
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
import {Theme} from '../../config/theme';
import {TRAVEL_MODES} from '../../config/constants';
import type {TravelMode} from '../../config/constants';
import type {Place} from '../../models/Location';
import type {ComputedRoute} from '../../models/Route';
import {formatDuration, formatDistance} from '../../services/routing';

interface Props {
  places: Place[];
  travelMode: TravelMode;
  route: ComputedRoute | null;
  isRouting: boolean;
  routeError: string | null;
  onRemovePlace: (id: string) => void;
  onSetTravelMode: (mode: TravelMode) => void;
  onGenerateRoute: () => void;
  onClearAll: () => void;
}

export default function StopsSheet({
  places,
  travelMode,
  route,
  isRouting,
  routeError,
  onRemovePlace,
  onSetTravelMode,
  onGenerateRoute,
  onClearAll,
}: Props) {
  const insets = useSafeAreaInsets();

  if (places.length === 0) return null;

  return (
    <View style={[styles.container, {paddingBottom: insets.bottom + Theme.space.sm}]}>
      {/* Drag handle */}
      <View style={styles.handleRow}>
        <View style={styles.handle} />
      </View>

      {/* Travel mode selector */}
      <View style={styles.modesRow}>
        {TRAVEL_MODES.map((m) => (
          <TouchableOpacity
            key={m.key}
            style={[styles.modeBtn, travelMode === m.key && styles.modeBtnActive]}
            onPress={() => onSetTravelMode(m.key)}
            activeOpacity={0.7}>
            <Text style={[styles.modeLbl, travelMode === m.key && styles.modeLblActive]}>
              {m.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Stops list */}
      <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
        {places.map((place, idx) => (
          <View key={place.id} style={styles.stopRow}>
            <View style={styles.stopIndex}>
              <Text style={styles.stopIndexTxt}>{idx + 1}</Text>
            </View>
            <View style={styles.stopInfo}>
              <Text style={styles.stopName} numberOfLines={1}>{place.name}</Text>
              <Text style={styles.stopAddr} numberOfLines={1}>{place.address}</Text>
            </View>
            <TouchableOpacity onPress={() => onRemovePlace(place.id)} hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
              <Text style={styles.removeBtn}>✕</Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>

      {/* Route summary */}
      {route && (
        <View style={styles.routeSummary}>
          <Text style={styles.summaryText}>
            {formatDistance(route.totalDistanceMeters)} · {formatDuration(route.totalDurationSeconds)}
          </Text>
        </View>
      )}

      {/* Error */}
      {routeError && (
        <Text style={styles.errorText}>{routeError}</Text>
      )}

      {/* Action buttons */}
      <View style={styles.actions}>
        <TouchableOpacity style={styles.clearBtn} onPress={onClearAll} activeOpacity={0.7}>
          <Text style={styles.clearTxt}>Clear All</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.generateBtn, (isRouting || places.length < 1) && styles.generateBtnDisabled]}
          onPress={onGenerateRoute}
          disabled={isRouting || places.length < 1}
          activeOpacity={0.7}>
          {isRouting ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Text style={styles.generateTxt}>Generate Route</Text>
          )}
        </TouchableOpacity>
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
    maxHeight: '45%',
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
    gap: Theme.space.sm,
    marginBottom: Theme.space.sm,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Theme.radius.sm,
    backgroundColor: Theme.card,
    alignItems: 'center',
  },
  modeBtnActive: {
    backgroundColor: Theme.primary,
  },
  modeLbl: {fontSize: Theme.font.sm, fontWeight: '600', color: Theme.textSecondary},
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
  removeBtn: {fontSize: 16, color: Theme.textMuted, paddingHorizontal: 4},
  routeSummary: {
    alignItems: 'center',
    paddingVertical: Theme.space.sm,
  },
  summaryText: {
    fontSize: Theme.font.md,
    fontWeight: '700',
    color: Theme.primary,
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
  },
  clearTxt: {fontSize: Theme.font.md, fontWeight: '600', color: Theme.textSecondary},
  generateBtn: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.primary,
    alignItems: 'center',
  },
  generateBtnDisabled: {opacity: 0.5},
  generateTxt: {fontSize: Theme.font.md, fontWeight: '700', color: '#FFF'},
});
