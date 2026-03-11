/**
 * PreviousTripsSheet — full-screen overlay showing trip history.
 *
 * Accessible from the hamburger menu → "Previous Trips".
 * Each trip card shows: date, mode, stops visited, distance, duration.
 * Swipe-to-delete or long-press to remove.
 */
import React, {useEffect, useRef, useMemo} from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  ScrollView,
  Platform,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {Theme} from '../../config/theme';
import useAppColors from '../../hooks/useAppColors';
import useTripHistoryStore, {type SavedTrip} from '../../store/useTripHistoryStore';
import useSavedTripsStore from '../../store/useSavedTripsStore';
import {formatDuration, formatDistance} from '../../services/routing';
import useSettingsStore from '../../store/useSettingsStore';
import type {TravelMode} from '../../config/constants';

const MODE_ICON: Record<TravelMode, string> = {
  driving: 'car',
  'transit-metro': 'train',
  'transit-bus': 'bus',
  cycling: 'bicycle',
  walking: 'walk',
};

const MODE_COLOR: Record<TravelMode, string> = {
  driving: '#2563EB',
  'transit-metro': '#7C3AED',
  'transit-bus': '#D97706',
  cycling: '#059669',
  walking: '#16A34A',
};

const MODE_LABEL: Record<TravelMode, string> = {
  driving: 'Driving',
  'transit-metro': 'Metro',
  'transit-bus': 'Bus',
  cycling: 'Cycling',
  walking: 'Walking',
};

interface Props {
  visible: boolean;
  onClose: () => void;
  /** Called when the user taps "Repeat" on a trip card. */
  onRepeatTrip?: (trip: SavedTrip) => void;
}

/** Format ISO date to a friendly string like "Mar 10, 2026 · 2:30 PM" */
function formatTripDate(iso: string): string {
  try {
    const d = new Date(iso);
    const month = d.toLocaleString('en-US', {month: 'short'});
    const day = d.getDate();
    const year = d.getFullYear();
    const time = d.toLocaleString('en-US', {hour: 'numeric', minute: '2-digit', hour12: true});
    return `${month} ${day}, ${year} · ${time}`;
  } catch {
    return iso;
  }
}

export default function PreviousTripsSheet({visible, onClose, onRepeatTrip}: Props) {
  const insets = useSafeAreaInsets();
  const C = useAppColors();

  const trips = useTripHistoryStore((s) => s.trips);
  const removeTrip = useTripHistoryStore((s) => s.removeTrip);
  const clearAll = useTripHistoryStore((s) => s.clearAll);

  const saveTrip = useSavedTripsStore((s) => s.saveTrip);
  const unsaveTrip = useSavedTripsStore((s) => s.removeTrip);
  // Select the raw array — stable reference, no new object on every render
  const savedTrips = useSavedTripsStore((s) => s.trips);
  const savedTripIds = useMemo(() => new Set(savedTrips.map((t) => t.id)), [savedTrips]);
  const isSaved = (id: string) => savedTripIds.has(id);

  const translateX = useRef(new Animated.Value(-400)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
          damping: 22,
          stiffness: 200,
          mass: 0.9,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 260,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: -400,
          duration: 240,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 240,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, translateX, backdropOpacity]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={visible ? 'auto' : 'none'}>
      {/* Backdrop */}
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View style={[styles.backdrop, {opacity: backdropOpacity}]} />
      </TouchableWithoutFeedback>

      {/* Panel */}
      <Animated.View
        style={[
          styles.panel,
          {
            backgroundColor: C.bg,
            paddingTop: insets.top + 12,
            paddingBottom: insets.bottom + 16,
            transform: [{translateX}],
          },
        ]}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} activeOpacity={0.7} hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
            <Ionicons name="arrow-back" size={22} color={C.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, {color: C.text}]}>Previous Trips</Text>
          <View style={{width: 22}} />
        </View>

        {/* Trip count */}
        {trips.length > 0 && (
          <View style={styles.countRow}>
            <Text style={[styles.countText, {color: C.textSecondary}]}>
              {trips.length} trip{trips.length !== 1 ? 's' : ''}
            </Text>
            <TouchableOpacity onPress={clearAll} activeOpacity={0.7}>
              <Text style={styles.clearText}>Clear All</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Trip list */}
        <ScrollView
          style={styles.list}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={trips.length === 0 ? styles.emptyContainer : undefined}>

          {trips.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="map-outline" size={48} color={C.textMuted} />
              <Text style={[styles.emptyTitle, {color: C.text}]}>No trips yet</Text>
              <Text style={[styles.emptySubtitle, {color: C.textSecondary}]}>
                Your completed trips will appear here. Start exploring!
              </Text>
            </View>
          ) : (
            trips.map((trip) => (
              <TripCard
                key={trip.id}
                trip={trip}
                colors={C}
                saved={isSaved(trip.id)}
                onDelete={() => removeTrip(trip.id)}
                onToggleSave={() =>
                  isSaved(trip.id) ? unsaveTrip(trip.id) : saveTrip(trip)
                }
                onRepeat={() => onRepeatTrip?.(trip)}
              />
            ))
          )}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

/* ─── Trip Card ─── */

interface TripCardProps {
  trip: SavedTrip;
  colors: ReturnType<typeof useAppColors>;
  saved: boolean;
  onDelete: () => void;
  onToggleSave: () => void;
  onRepeat: () => void;
}

function TripCard({trip, colors: C, saved, onDelete, onToggleSave, onRepeat}: TripCardProps) {
  const distanceUnit = useSettingsStore((s) => s.distanceUnit);
  const modeColor = MODE_COLOR[trip.mode] ?? '#2563EB';
  const modeIcon = MODE_ICON[trip.mode] ?? 'map';
  const modeLabel = MODE_LABEL[trip.mode] ?? trip.mode;
  const allVisited = trip.visitedCount === trip.totalStops;

  return (
    <View style={[styles.card, {backgroundColor: C.card, borderColor: C.border}]}>
      {/* Top row: mode badge + date + delete */}
      <View style={styles.cardTop}>
        <View style={[styles.modeBadge, {backgroundColor: modeColor + '18'}]}>
          <Ionicons name={modeIcon} size={14} color={modeColor} />
          <Text style={[styles.modeBadgeText, {color: modeColor}]}>{modeLabel}</Text>
        </View>
        <Text style={[styles.cardDate, {color: C.textSecondary}]}>
          {formatTripDate(trip.startedAt)}
        </Text>
        <TouchableOpacity
          onPress={onToggleSave}
          activeOpacity={0.6}
          hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
          <Ionicons
            name={saved ? 'bookmark' : 'bookmark-outline'}
            size={18}
            color={saved ? Theme.primary : C.textMuted}
          />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={onDelete}
          activeOpacity={0.6}
          hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
          <Ionicons name="trash-outline" size={16} color={C.textMuted} />
        </TouchableOpacity>
      </View>

      {/* Stops list (compact) */}
      <View style={styles.stopsColumn}>
        {trip.places.map((place, i) => {
          const visited = i < trip.visitedCount;
          return (
            <View key={i} style={styles.stopItem}>
              <View style={[styles.stopDot, visited ? styles.stopDotVisited : {backgroundColor: C.border}]}>
                {visited ? (
                  <Ionicons name="checkmark" size={8} color="#FFF" />
                ) : (
                  <Text style={styles.stopDotNum}>{i + 1}</Text>
                )}
              </View>
              {i < trip.places.length - 1 && (
                <View style={[styles.stopConnector, {backgroundColor: visited ? Theme.primary + '40' : C.border}]} />
              )}
              <Text
                style={[styles.stopText, {color: visited ? C.text : C.textMuted}]}
                numberOfLines={1}>
                {place.name}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Stats row */}
      <View style={[styles.statsRow, {borderTopColor: C.divider}]}>
        <View style={styles.statChip}>
          <Ionicons name="time-outline" size={13} color={C.textSecondary} />
          <Text style={[styles.statText, {color: C.text}]}>
            {formatDuration(trip.durationSeconds)}
          </Text>
        </View>
        <View style={styles.statChip}>
          <Ionicons name="map-outline" size={13} color={C.textSecondary} />
          <Text style={[styles.statText, {color: C.text}]}>
            {formatDistance(trip.distanceMeters, distanceUnit)}
          </Text>
        </View>
        <View style={styles.statChip}>
          <Ionicons
            name={allVisited ? 'checkmark-circle' : 'flag-outline'}
            size={13}
            color={allVisited ? Theme.primary : C.textSecondary}
          />
          <Text style={[styles.statText, {color: C.text}]}>
            {trip.visitedCount}/{trip.totalStops}
          </Text>
        </View>
      </View>

      {/* Repeat trip button */}
      <TouchableOpacity
        style={[styles.repeatBtn, {borderTopColor: C.divider}]}
        onPress={onRepeat}
        activeOpacity={0.7}>
        <Ionicons name="refresh" size={14} color={Theme.primary} />
        <Text style={styles.repeatBtnText}>Repeat Trip</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  panel: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '92%',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: {width: 8, height: 0},
        shadowOpacity: 0.3,
        shadowRadius: 20,
      },
      android: {elevation: 20},
    }),
  },

  /* Header */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingBottom: 14,
    gap: 12,
  },
  headerTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 0.2,
  },

  /* Count row */
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 10,
  },
  countText: {
    fontSize: 13,
    fontWeight: '500',
  },
  clearText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FF5A5A',
  },

  /* List */
  list: {
    flex: 1,
    paddingHorizontal: 14,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  /* Empty state */
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 32,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 4,
  },
  emptySubtitle: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 20,
  },

  /* Card */
  card: {
    borderRadius: Theme.radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 12,
    overflow: 'hidden',
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    paddingBottom: 8,
  },
  modeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  modeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  cardDate: {
    flex: 1,
    fontSize: 11,
    fontWeight: '500',
  },

  /* Stops column */
  stopsColumn: {
    paddingHorizontal: 14,
    paddingBottom: 10,
  },
  stopItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 3,
  },
  stopDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  stopDotVisited: {
    backgroundColor: Theme.primary,
  },
  stopDotNum: {
    fontSize: 9,
    fontWeight: '700',
    color: '#FFF',
  },
  stopConnector: {
    position: 'absolute',
    left: 8,
    top: 21,
    width: 2,
    height: 12,
    borderRadius: 1,
  },
  stopText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
  },

  /* Stats */
  statsRow: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 16,
  },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 12,
    fontWeight: '600',
  },

  /* Repeat trip */
  repeatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: 10,
  },
  repeatBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: Theme.primary,
  },
});
