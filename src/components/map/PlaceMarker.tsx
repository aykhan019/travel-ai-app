import React from 'react';
import {StyleSheet, Text, View, TouchableOpacity} from 'react-native';
import Mapbox from '@rnmapbox/maps';
import type {Place} from '../../models/Location';
import {Theme} from '../../config/theme';

interface Props {
  place: Place;
  index: number;
  onPress?: () => void;
}

export default function PlaceMarker({place, index, onPress}: Props) {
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
          <View style={styles.pin}>
            <Text style={styles.number}>{index + 1}</Text>
          </View>
          <View style={styles.tail} />
        </View>
      </TouchableOpacity>
    </Mapbox.MarkerView>
  );
}

const styles = StyleSheet.create({
  container: {alignItems: 'center'},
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
});
