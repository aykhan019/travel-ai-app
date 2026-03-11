/**
 * StopArrivalSheet — celebration overlay when the user arrives at a stop.
 *
 * Slides up from the bottom with a spring animation.
 * Shows the stop name, a checkmark, and "Continue" / "End Trip" buttons.
 */
import React, {useEffect, useRef, useMemo} from 'react';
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
import useSavedPlacesStore from '../../store/useSavedPlacesStore';
import {formatDistance, formatDuration} from '../../services/routing';
import useSettingsStore from '../../store/useSettingsStore';

interface Props {
  onContinue: () => void;
  onEndTrip: () => void;
}

export default function StopArrivalSheet({onContinue, onEndTrip}: Props) {
  const insets = useSafeAreaInsets();
  const C = useAppColors();
  const distanceUnit = useSettingsStore((s) => s.distanceUnit);

  const status = useTripStore((s) => s.status);
  const places = useTripStore((s) => s.places);
  const currentLegIndex = useTripStore((s) => s.currentLegIndex);
  const route = useTripStore((s) => s.route);

  /* Saved places */
  const savedPlacesList = useSavedPlacesStore((s) => s.places);
  const savePlace = useSavedPlacesStore((s) => s.savePlace);
  const unsavePlace = useSavedPlacesStore((s) => s.removePlace);
  const savedIds = useMemo(() => new Set(savedPlacesList.map((p) => p.id)), [savedPlacesList]);

  const visible = status === 'arrived';
  const translateY = useRef(new Animated.Value(400)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          damping: 18,
          stiffness: 200,
          mass: 0.9,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 400,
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

  if (!visible) return null;

  const arrivedPlace = places[currentLegIndex];
  const currentLeg = route?.legs[currentLegIndex];
  const stopNumber = currentLegIndex + 1;
  const totalStops = places.length;
  const isLastStop = currentLegIndex >= totalStops - 1;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={visible ? 'auto' : 'none'}>
      {/* Backdrop */}
      <TouchableWithoutFeedback onPress={onContinue}>
        <Animated.View style={[styles.backdrop, {opacity: backdropOpacity}]} />
      </TouchableWithoutFeedback>

      {/* Sheet */}
      <Animated.View
        style={[
          styles.sheet,
          {
            backgroundColor: C.sheet,
            paddingBottom: insets.bottom + 20,
            transform: [{translateY}],
          },
        ]}>

        {/* Success icon */}
        <View style={styles.successCircle}>
          <Ionicons name="checkmark" size={36} color="#FFF" />
        </View>

        {/* Title */}
        <Text style={[styles.title, {color: C.text}]}>
          You've arrived!
        </Text>

        {/* Place name */}
        <View style={styles.placeRow}>
          <View style={styles.stopBadge}>
            <Text style={styles.stopBadgeText}>{stopNumber}</Text>
          </View>
          <Text style={[styles.placeName, {color: C.text}]} numberOfLines={2}>
            {arrivedPlace?.name ?? 'Destination'}
          </Text>
        </View>

        {/* Save place button */}
        {arrivedPlace && (
          <TouchableOpacity
            style={[
              styles.savePlaceBtn,
              {backgroundColor: savedIds.has(arrivedPlace.id) ? '#EF444418' : C.card},
            ]}
            onPress={() =>
              savedIds.has(arrivedPlace.id)
                ? unsavePlace(arrivedPlace.id)
                : savePlace({id: arrivedPlace.id, name: arrivedPlace.name, address: arrivedPlace.address, coordinates: arrivedPlace.coordinates})
            }
            activeOpacity={0.7}>
            <Ionicons
              name={savedIds.has(arrivedPlace.id) ? 'heart' : 'heart-outline'}
              size={16}
              color={savedIds.has(arrivedPlace.id) ? '#EF4444' : C.textSecondary}
            />
            <Text style={[styles.savePlaceBtnText, {color: savedIds.has(arrivedPlace.id) ? '#EF4444' : C.textSecondary}]}>
              {savedIds.has(arrivedPlace.id) ? 'Saved' : 'Save Place'}
            </Text>
          </TouchableOpacity>
        )}

        {/* Leg stats */}
        {currentLeg && (
          <View style={[styles.statsRow, {backgroundColor: C.card}]}>
            <View style={styles.stat}>
              <Ionicons name="speedometer-outline" size={16} color={Theme.primary} />
              <Text style={[styles.statValue, {color: C.text}]}>
                {formatDistance(currentLeg.distanceMeters, distanceUnit)}
              </Text>
              <Text style={[styles.statLabel, {color: C.textSecondary}]}>distance</Text>
            </View>
            <View style={[styles.statDivider, {backgroundColor: C.divider}]} />
            <View style={styles.stat}>
              <Ionicons name="time-outline" size={16} color={Theme.primary} />
              <Text style={[styles.statValue, {color: C.text}]}>
                {formatDuration(currentLeg.durationSeconds)}
              </Text>
              <Text style={[styles.statLabel, {color: C.textSecondary}]}>travel time</Text>
            </View>
            <View style={[styles.statDivider, {backgroundColor: C.divider}]} />
            <View style={styles.stat}>
              <Ionicons name="flag-outline" size={16} color={Theme.primary} />
              <Text style={[styles.statValue, {color: C.text}]}>
                {stopNumber}/{totalStops}
              </Text>
              <Text style={[styles.statLabel, {color: C.textSecondary}]}>stops</Text>
            </View>
          </View>
        )}

        {/* Actions */}
        <View style={styles.actions}>
          {!isLastStop ? (
            <>
              <TouchableOpacity
                style={[styles.secondaryBtn, {backgroundColor: C.card}]}
                onPress={onEndTrip}
                activeOpacity={0.7}>
                <Ionicons name="stop-circle-outline" size={18} color="#FF5A5A" />
                <Text style={[styles.secondaryBtnText, {color: C.textSecondary}]}>End Trip</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={onContinue}
                activeOpacity={0.8}>
                <Text style={styles.primaryBtnText}>Next Stop</Text>
                <Ionicons name="arrow-forward" size={18} color="#FFF" />
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              style={[styles.primaryBtn, {flex: 1}]}
              onPress={onContinue}
              activeOpacity={0.8}>
              <Ionicons name="trophy" size={18} color="#FFF" />
              <Text style={styles.primaryBtnText}>Complete Trip</Text>
            </TouchableOpacity>
          )}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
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
  successCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Theme.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
    ...Platform.select({
      ios: {
        shadowColor: Theme.primary,
        shadowOffset: {width: 0, height: 4},
        shadowOpacity: 0.35,
        shadowRadius: 10,
      },
      android: {elevation: 8},
    }),
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 0.2,
    marginBottom: 12,
  },
  placeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 18,
  },
  stopBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Theme.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stopBadgeText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '800',
  },
  placeName: {
    fontSize: 17,
    fontWeight: '600',
    flex: 1,
  },

  /* Save place button */
  savePlaceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 14,
  },
  savePlaceBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },

  /* Stats row */
  statsRow: {
    flexDirection: 'row',
    borderRadius: Theme.radius.md,
    paddingVertical: 14,
    paddingHorizontal: 12,
    marginBottom: 20,
    alignSelf: 'stretch',
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  statValue: {
    fontSize: 15,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  statDivider: {
    width: 1,
    alignSelf: 'stretch',
  },

  /* Actions */
  actions: {
    flexDirection: 'row',
    gap: 10,
    alignSelf: 'stretch',
  },
  primaryBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.primary,
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFF',
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 16,
    borderRadius: Theme.radius.md,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
