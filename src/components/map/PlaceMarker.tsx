/**
 * PlaceMarker — numbered pin on the map for each selected stop.
 *
 * During trip mode:
 *  • visited=true  → green circle with white checkmark
 *  • isCurrent=true → pulsing/highlighted marker (larger, accent border)
 *  • default        → standard numbered pin
 */
import React from 'react';
import {StyleSheet, Text, View, TouchableOpacity} from 'react-native';
import Mapbox from '@rnmapbox/maps';
import Ionicons from 'react-native-vector-icons/Ionicons';
import type {Place} from '../../models/Location';
import {Theme} from '../../config/theme';

interface Props {
  place: Place;
  index: number;
  onPress?: () => void;
  /** True when this stop has been visited during an active trip. */
  visited?: boolean;
  /** True when this is the stop the user is currently heading to. */
  isCurrent?: boolean;
}

export default function PlaceMarker({place, index, onPress, visited, isCurrent}: Props) {
  const lng = Number(place.coordinates[0]);
  const lat = Number(place.coordinates[1]);
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null;

  return (
    <Mapbox.MarkerView
      id={`place-${place.id}`}
      coordinate={[lng, lat]}
      anchor={{x: 0.5, y: 1}}>
      <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
        <View style={styles.container}>
          {visited ? (
            /* ── Visited marker: green circle + checkmark ── */
            <>
              <View style={styles.visitedPin}>
                <Ionicons name="checkmark" size={16} color="#FFF" />
              </View>
              <View style={styles.visitedTail} />
            </>
          ) : isCurrent ? (
            /* ── Current destination: larger, accent-highlighted ── */
            <>
              <View style={styles.currentPinOuter}>
                <View style={styles.currentPin}>
                  <Text style={styles.currentNumber}>{index + 1}</Text>
                </View>
              </View>
              <View style={styles.currentTail} />
            </>
          ) : (
            /* ── Default numbered pin ── */
            <>
              <View style={styles.pin}>
                <Text style={styles.number}>{index + 1}</Text>
              </View>
              <View style={styles.tail} />
            </>
          )}
        </View>
      </TouchableOpacity>
    </Mapbox.MarkerView>
  );
}

const styles = StyleSheet.create({
  container: {alignItems: 'center'},

  /* Default pin */
  pin: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Theme.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  number: {color: '#FFFFFF', fontSize: 14, fontWeight: '800'},
  tail: {
    width: 3,
    height: 8,
    backgroundColor: Theme.primary,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },

  /* Visited pin */
  visitedPin: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Theme.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    opacity: 0.75,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 3,
  },
  visitedTail: {
    width: 2,
    height: 6,
    backgroundColor: Theme.primary,
    opacity: 0.5,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },

  /* Current destination pin — larger with accent ring */
  currentPinOuter: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(87,199,133,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  currentPin: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FF6B35',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#FF6B35',
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 8,
  },
  currentNumber: {color: '#FFFFFF', fontSize: 15, fontWeight: '800'},
  currentTail: {
    width: 3,
    height: 8,
    backgroundColor: '#FF6B35',
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
});
