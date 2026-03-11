/**
 * TripNavigationBar — floating top bar during active trip navigation.
 *
 * Layout:
 *  ┌──────────────────────────────────────────────┐
 *  │  [End]   Next: Hagia Sophia          3.2 km  │
 *  │          ──────────── progress bar ─────────  │
 *  │   ● ● ○ ○           ETA: 12 min              │
 *  │                                    [Navigate] │
 *  └──────────────────────────────────────────────┘
 */
import React, {useEffect, useRef} from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Platform,
  Linking,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {Theme} from '../../config/theme';
import useAppColors from '../../hooks/useAppColors';
import useTripStore from '../../store/useTripStore';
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

interface Props {
  onEndTrip: () => void;
  onCenterRoute: () => void;
}

export default function TripNavigationBar({onEndTrip, onCenterRoute}: Props) {
  const insets = useSafeAreaInsets();
  const C = useAppColors();

  const distanceUnit = useSettingsStore((s) => s.distanceUnit);
  const status = useTripStore((s) => s.status);
  const route = useTripStore((s) => s.route);
  const places = useTripStore((s) => s.places);
  const currentLegIndex = useTripStore((s) => s.currentLegIndex);
  const visitedStopIndices = useTripStore((s) => s.visitedStopIndices);

  // Slide-in animation
  const translateY = useRef(new Animated.Value(-200)).current;

  useEffect(() => {
    if (status === 'active' || status === 'arrived') {
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        damping: 20,
        stiffness: 180,
      }).start();
    } else {
      Animated.timing(translateY, {
        toValue: -200,
        duration: 250,
        useNativeDriver: true,
      }).start();
    }
  }, [status, translateY]);

  if (!route || places.length === 0) return null;
  if (status !== 'active' && status !== 'arrived') return null;

  const currentLeg = route.legs[currentLegIndex];
  const nextPlace = places[currentLegIndex] ?? places[places.length - 1];
  const mode = route.mode;
  const modeColor = MODE_COLOR[mode] ?? '#2563EB';

  // Remaining distance & time for the current leg
  const remainingDist = currentLeg?.distanceMeters ?? 0;
  const remainingTime = currentLeg?.durationSeconds ?? 0;

  // Overall progress
  const totalStops = places.length;
  const visited = visitedStopIndices.length;
  const progressFraction = totalStops > 0 ? visited / totalStops : 0;

  // Open native maps for turn-by-turn
  const handleNavigate = () => {
    if (!nextPlace) return;
    const [lng, lat] = nextPlace.coordinates;
    const label = encodeURIComponent(nextPlace.name);

    if (Platform.OS === 'ios') {
      Linking.openURL(`maps:?daddr=${lat},${lng}&dirflg=d`);
    } else {
      Linking.openURL(`google.navigation:q=${lat},${lng}`).catch(() => {
        Linking.openURL(`geo:${lat},${lng}?q=${lat},${lng}(${label})`);
      });
    }
  };

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: C.sheet,
          paddingTop: insets.top + 8,
          transform: [{translateY}],
        },
      ]}>

      {/* Row 1: End button + destination name + distance */}
      <View style={styles.topRow}>
        <TouchableOpacity
          style={styles.endBtn}
          onPress={onEndTrip}
          activeOpacity={0.7}>
          <Ionicons name="close" size={16} color="#FFF" />
        </TouchableOpacity>

        <View style={styles.destInfo}>
          <Text style={[styles.destLabel, {color: C.textSecondary}]}>Next stop</Text>
          <Text style={[styles.destName, {color: C.text}]} numberOfLines={1}>
            {nextPlace?.name ?? 'Destination'}
          </Text>
        </View>

        <View style={styles.distBadge}>
          <Ionicons name={MODE_ICON[mode]} size={14} color={modeColor} />
          <Text style={[styles.distText, {color: modeColor}]}>
            {formatDistance(remainingDist, distanceUnit)}
          </Text>
        </View>
      </View>

      {/* Progress bar */}
      <View style={[styles.progressTrack, {backgroundColor: C.card}]}>
        <View
          style={[
            styles.progressFill,
            {
              backgroundColor: Theme.primary,
              width: `${Math.max(progressFraction * 100, 2)}%`,
            },
          ]}
        />
      </View>

      {/* Row 2: Progress dots + ETA + Navigate button */}
      <View style={styles.bottomRow}>
        {/* Progress dots */}
        <View style={styles.dotsRow}>
          {places.map((_, i) => {
            const isVisited = visitedStopIndices.includes(i);
            const isCurrent = i === currentLegIndex;
            return (
              <View
                key={i}
                style={[
                  styles.dot,
                  isVisited && styles.dotVisited,
                  isCurrent && styles.dotCurrent,
                  !isVisited && !isCurrent && {backgroundColor: C.border},
                ]}
              />
            );
          })}
        </View>

        {/* ETA */}
        <View style={styles.etaWrap}>
          <Ionicons name="time-outline" size={14} color={C.textSecondary} />
          <Text style={[styles.etaText, {color: C.text}]}>
            {formatDuration(remainingTime)}
          </Text>
        </View>

        {/* Navigate + Center */}
        <View style={styles.actionBtns}>
          <TouchableOpacity
            style={styles.centerBtn}
            onPress={onCenterRoute}
            activeOpacity={0.7}>
            <Ionicons name="locate" size={18} color={Theme.primary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.navBtn, {backgroundColor: modeColor}]}
            onPress={handleNavigate}
            activeOpacity={0.8}>
            <Ionicons name="navigate" size={16} color="#FFF" />
            <Text style={styles.navBtnText}>Navigate</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomLeftRadius: Theme.radius.xl,
    borderBottomRightRadius: Theme.radius.xl,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: {width: 0, height: 4},
        shadowOpacity: 0.15,
        shadowRadius: 12,
      },
      android: {elevation: 12},
    }),
    zIndex: 100,
  },

  /* Row 1 */
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  endBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FF5A5A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  destInfo: {
    flex: 1,
  },
  destLabel: {
    fontSize: 11,
    fontWeight: '500',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  destName: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  distBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.06)',
  },
  distText: {
    fontSize: 13,
    fontWeight: '700',
  },

  /* Progress bar */
  progressTrack: {
    height: 4,
    borderRadius: 2,
    marginBottom: 10,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },

  /* Row 2 */
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 5,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#D1D5DB',
  },
  dotVisited: {
    backgroundColor: Theme.primary,
  },
  dotCurrent: {
    backgroundColor: Theme.primary,
    width: 16,
    borderRadius: 4,
  },
  etaWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  etaText: {
    fontSize: 14,
    fontWeight: '600',
  },
  actionBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  centerBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(87,199,133,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
  },
  navBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFF',
  },
});
