import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import Mapbox from '@rnmapbox/maps';
import type {SelectedPlace} from '../../types/places';

interface PlaceMarkerProps {
  place: SelectedPlace;
  index: number;
}

export default function PlaceMarker({place, index}: PlaceMarkerProps) {
  return (
    <Mapbox.MarkerView
      id={`place-marker-${place.id}`}
      coordinate={place.coordinates}
      anchor={{x: 0.5, y: 1}}>
      <View style={styles.container}>
        <View style={styles.pin}>
          <Text style={styles.pinNumber}>{index + 1}</Text>
        </View>
        <View style={styles.tail} />
      </View>
    </Mapbox.MarkerView>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  pin: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#EF4444',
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
  pinNumber: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  tail: {
    width: 3,
    height: 8,
    backgroundColor: '#EF4444',
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
});
