/**
 * TripSummarySheet — shown when the trip is completed.
 *
 * Displays total stats (time, distance, stops) and a "Done" button.
 */
import React, {useEffect, useRef} from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  Platform,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {Theme} from '../../config/theme';
import useAppColors from '../../hooks/useAppColors';
import useTripStore from '../../store/useTripStore';
import {formatDistance, formatDuration} from '../../services/routing';
import useSettingsStore from '../../store/useSettingsStore';

interface Props {
  onDone: () => void;
}

export default function TripSummarySheet({onDone}: Props) {
  const insets = useSafeAreaInsets();
  const C = useAppColors();
  const distanceUnit = useSettingsStore((s) => s.distanceUnit);

  const status = useTripStore((s) => s.status);
  const route = useTripStore((s) => s.route);
  const places = useTripStore((s) => s.places);
  const visitedStopIndices = useTripStore((s) => s.visitedStopIndices);
  const elapsedSeconds = useTripStore((s) => s.elapsedSeconds);

  const visible = status === 'completed';
  const translateY = useRef(new Animated.Value(500)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          damping: 18,
          stiffness: 180,
          mass: 0.9,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 500,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, translateY, backdropOpacity]);

  if (!visible || !route) return null;

  const totalDist = route.totalDistanceMeters;
  const elapsed = elapsedSeconds();
  const visitedCount = visitedStopIndices.length;
  const totalStops = places.length;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={visible ? 'auto' : 'none'}>
      {/* Backdrop */}
      <TouchableWithoutFeedback onPress={onDone}>
        <Animated.View style={[styles.backdrop, {opacity: backdropOpacity}]} />
      </TouchableWithoutFeedback>

      {/* Sheet */}
      <Animated.View
        style={[
          styles.sheet,
          {
            backgroundColor: C.sheet,
            paddingBottom: insets.bottom + 24,
            transform: [{translateY}],
          },
        ]}>

        {/* Trophy icon */}
        <View style={styles.trophyCircle}>
          <Ionicons name="trophy" size={38} color="#FFF" />
        </View>

        <Text style={[styles.title, {color: C.text}]}>Trip Complete!</Text>
        <Text style={[styles.subtitle, {color: C.textSecondary}]}>
          Great job exploring! Here's your trip summary.
        </Text>

        {/* Stats grid */}
        <View style={[styles.statsGrid, {backgroundColor: C.card}]}>
          <View style={styles.statItem}>
            <Ionicons name="time-outline" size={22} color={Theme.primary} />
            <Text style={[styles.statValue, {color: C.text}]}>
              {formatDuration(elapsed)}
            </Text>
            <Text style={[styles.statLabel, {color: C.textSecondary}]}>Total Time</Text>
          </View>
          <View style={styles.statItem}>
            <Ionicons name="map-outline" size={22} color="#2563EB" />
            <Text style={[styles.statValue, {color: C.text}]}>
              {formatDistance(totalDist, distanceUnit)}
            </Text>
            <Text style={[styles.statLabel, {color: C.textSecondary}]}>Distance</Text>
          </View>
          <View style={styles.statItem}>
            <Ionicons name="flag-outline" size={22} color="#D97706" />
            <Text style={[styles.statValue, {color: C.text}]}>
              {visitedCount}/{totalStops}
            </Text>
            <Text style={[styles.statLabel, {color: C.textSecondary}]}>Stops Visited</Text>
          </View>
        </View>

        {/* Visited places list */}
        <View style={styles.placesList}>
          {places.map((place, i) => {
            const wasVisited = visitedStopIndices.includes(i);
            return (
              <View key={place.id} style={[styles.placeItem, {borderBottomColor: C.divider}]}>
                <View style={[styles.placeDot, wasVisited ? styles.placeDotVisited : {backgroundColor: C.border}]}>
                  {wasVisited ? (
                    <Ionicons name="checkmark" size={10} color="#FFF" />
                  ) : (
                    <Text style={styles.placeDotNum}>{i + 1}</Text>
                  )}
                </View>
                <Text
                  style={[
                    styles.placeText,
                    {color: wasVisited ? C.text : C.textMuted},
                    wasVisited && styles.placeTextVisited,
                  ]}
                  numberOfLines={1}>
                  {place.name}
                </Text>
                {wasVisited && (
                  <Ionicons name="checkmark-circle" size={16} color={Theme.primary} />
                )}
              </View>
            );
          })}
        </View>

        {/* Done button */}
        <TouchableOpacity
          style={styles.doneBtn}
          onPress={onDone}
          activeOpacity={0.8}>
          <Ionicons name="home-outline" size={18} color="#FFF" />
          <Text style={styles.doneBtnText}>Done</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: Theme.radius.xl,
    borderTopRightRadius: Theme.radius.xl,
    paddingHorizontal: 24,
    paddingTop: 28,
    alignItems: 'center',
    maxHeight: '85%',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: {width: 0, height: -4},
        shadowOpacity: 0.15,
        shadowRadius: 12,
      },
      android: {elevation: 16},
    }),
  },
  trophyCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#F59E0B',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
    ...Platform.select({
      ios: {
        shadowColor: '#F59E0B',
        shadowOffset: {width: 0, height: 4},
        shadowOpacity: 0.35,
        shadowRadius: 10,
      },
      android: {elevation: 8},
    }),
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 0.2,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 20,
    textAlign: 'center',
  },

  /* Stats grid */
  statsGrid: {
    flexDirection: 'row',
    borderRadius: Theme.radius.lg,
    paddingVertical: 18,
    paddingHorizontal: 8,
    alignSelf: 'stretch',
    marginBottom: 18,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    fontSize: 17,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '500',
  },

  /* Places list */
  placesList: {
    alignSelf: 'stretch',
    marginBottom: 20,
  },
  placeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  placeDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeDotVisited: {
    backgroundColor: Theme.primary,
  },
  placeDotNum: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFF',
  },
  placeText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  placeTextVisited: {
    fontWeight: '600',
  },

  /* Done button */
  doneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    alignSelf: 'stretch',
    paddingVertical: 16,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.primary,
  },
  doneBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFF',
  },
});
