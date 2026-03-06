import React from 'react';
import {StyleSheet, Text, View, TouchableOpacity} from 'react-native';
import Mapbox from '@rnmapbox/maps';
import type {ItineraryStop, StopCategory, CrowdLevel} from '../../types/itinerary';

interface StopMarkerProps {
  stop: ItineraryStop;
  isActive: boolean;
  onPress: () => void;
}

const CATEGORY_COLORS: Record<StopCategory, string> = {
  landmark: '#3B82F6',
  food: '#F59E0B',
  shopping: '#EC4899',
  culture: '#8B5CF6',
  nature: '#10B981',
};

const CROWD_RING_COLORS: Record<CrowdLevel, string> = {
  low: '#10B981',
  medium: '#F59E0B',
  high: '#EF4444',
};

export default function StopMarker({stop, isActive, onPress}: StopMarkerProps) {
  const color = CATEGORY_COLORS[stop.category];
  const ringColor = CROWD_RING_COLORS[stop.crowdLevel];
  const size = isActive ? 40 : 32;

  return (
    <Mapbox.MarkerView
      id={`marker-${stop.id}`}
      coordinate={stop.coordinates}
      anchor={{x: 0.5, y: 0.5}}>
      <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
        <View
          style={[
            styles.outerRing,
            {
              width: size + 6,
              height: size + 6,
              borderRadius: (size + 6) / 2,
              borderColor: ringColor,
            },
          ]}>
          <View
            style={[
              styles.marker,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                borderColor: color,
                backgroundColor: '#FFFFFF',
              },
              isActive && styles.markerActive,
            ]}>
            <Text
              style={[
                styles.markerText,
                {color},
                isActive && styles.markerTextActive,
              ]}>
              {stop.order}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    </Mapbox.MarkerView>
  );
}

const styles = StyleSheet.create({
  outerRing: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
  },
  marker: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2.5,
    shadowColor: '#000000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  markerActive: {
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  markerText: {
    fontSize: 14,
    fontWeight: '700',
  },
  markerTextActive: {
    fontSize: 16,
  },
});
