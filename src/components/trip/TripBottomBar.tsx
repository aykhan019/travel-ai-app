/**
 * TripBottomBar — compact bottom bar during active trip.
 *
 * Shows the current leg info (from → to), a "I'm here" button for
 * manually confirming arrival, and the remaining stops count.
 *
 * Replaces the ItinerarySheet while a trip is active.
 */
import React, {useEffect, useRef} from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Platform,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {Theme} from '../../config/theme';
import useAppColors from '../../hooks/useAppColors';
import useTripStore from '../../store/useTripStore';
import {formatDuration, formatDistance} from '../../services/routing';
import useSettingsStore from '../../store/useSettingsStore';
import type {TravelMode} from '../../config/constants';

const MODE_COLOR: Record<TravelMode, string> = {
  driving: '#2563EB',
  'transit-metro': '#7C3AED',
  'transit-bus': '#D97706',
  cycling: '#059669',
  walking: '#16A34A',
};

interface Props {
  /** Called when user manually says "I've arrived" */
  onArrived: () => void;
  /** Report bottom bar height back to parent */
  onLayout?: (height: number) => void;
}

export default function TripBottomBar({onArrived, onLayout}: Props) {
  const insets = useSafeAreaInsets();
  const C = useAppColors();
  const distanceUnit = useSettingsStore((s) => s.distanceUnit);

  const status = useTripStore((s) => s.status);
  const route = useTripStore((s) => s.route);
  const places = useTripStore((s) => s.places);
  const currentLegIndex = useTripStore((s) => s.currentLegIndex);
  const visitedStopIndices = useTripStore((s) => s.visitedStopIndices);

  // Slide-up animation
  const translateY = useRef(new Animated.Value(200)).current;

  useEffect(() => {
    if (status === 'active') {
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        damping: 20,
        stiffness: 180,
      }).start();
    } else {
      Animated.timing(translateY, {
        toValue: 200,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [status, translateY]);

  if (status !== 'active' || !route || places.length === 0) return null;

  const currentLeg = route.legs[currentLegIndex];
  const nextPlace = places[currentLegIndex] ?? places[places.length - 1];
  const mode = route.mode;
  const modeColor = MODE_COLOR[mode] ?? '#2563EB';
  const remainingStops = places.length - visitedStopIndices.length;

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: C.sheet,
          paddingBottom: insets.bottom + 10,
          transform: [{translateY}],
        },
      ]}
      onLayout={(e) => onLayout?.(e.nativeEvent.layout.height)}>

      {/* Handle */}
      <View style={styles.handleRow}>
        <View style={[styles.handle, {backgroundColor: C.border}]} />
      </View>

      {/* Current leg info */}
      <View style={styles.legRow}>
        {/* Next stop indicator */}
        <View style={styles.legInfo}>
          <View style={[styles.legBadge, {backgroundColor: modeColor + '18'}]}>
            <Text style={[styles.legBadgeText, {color: modeColor}]}>
              {currentLegIndex + 1}
            </Text>
          </View>
          <View style={styles.legDetail}>
            <Text style={[styles.legTo, {color: C.text}]} numberOfLines={1}>
              {nextPlace?.name ?? 'Next stop'}
            </Text>
            <Text style={[styles.legStats, {color: C.textSecondary}]}>
              {formatDistance(currentLeg?.distanceMeters ?? 0, distanceUnit)} · {formatDuration(currentLeg?.durationSeconds ?? 0)}
            </Text>
          </View>
        </View>

        {/* Remaining stops badge */}
        <View style={[styles.remainingBadge, {backgroundColor: C.card}]}>
          <Ionicons name="flag-outline" size={13} color={C.textSecondary} />
          <Text style={[styles.remainingText, {color: C.textSecondary}]}>
            {remainingStops} left
          </Text>
        </View>
      </View>

      {/* I'm Here button */}
      <TouchableOpacity
        style={styles.arrivedBtn}
        onPress={onArrived}
        activeOpacity={0.8}>
        <Ionicons name="location" size={18} color="#FFF" />
        <Text style={styles.arrivedBtnText}>I'm Here</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: Theme.radius.xl,
    borderTopRightRadius: Theme.radius.xl,
    paddingHorizontal: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: {width: 0, height: -3},
        shadowOpacity: 0.12,
        shadowRadius: 8,
      },
      android: {elevation: 10},
    }),
    zIndex: 90,
  },

  handleRow: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },

  /* Current leg */
  legRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  legInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  legBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  legBadgeText: {
    fontSize: 15,
    fontWeight: '800',
  },
  legDetail: {
    flex: 1,
  },
  legTo: {
    fontSize: 15,
    fontWeight: '600',
  },
  legStats: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  remainingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  remainingText: {
    fontSize: 12,
    fontWeight: '600',
  },

  /* Arrived button */
  arrivedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.primary,
  },
  arrivedBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFF',
  },
});
