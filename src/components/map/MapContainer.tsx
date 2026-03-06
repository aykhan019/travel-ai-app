import React, {forwardRef, useImperativeHandle, useRef} from 'react';
import {StyleSheet, Platform, useColorScheme} from 'react-native';
import Mapbox from '@rnmapbox/maps';
import type {SelectedPlace} from '../../types/places';
import type {MapboxLocation} from '../../hooks/useLocation';
import type {ItineraryContract} from '../../types/itinerary';
import PlaceMarker from './PlaceMarker';
import StopMarker from './StopMarker';
import RoutePolyline from './RoutePolyline';

const PARIS_CENTER: [number, number] = [2.3522, 48.8566];
const DEFAULT_ZOOM = 12;

export interface MapContainerRef {
  flyTo: (coordinates: [number, number], zoom?: number) => void;
  fitBounds: (
    ne: [number, number],
    sw: [number, number],
    padding?: number[],
  ) => void;
}

interface MapContainerProps {
  selectedPlaces?: SelectedPlace[];
  itinerary?: ItineraryContract | null;
  activeStopIndex?: number;
  onMarkerPress?: (index: number) => void;
  onLocationUpdate?: (location: MapboxLocation) => void;
}

const MapContainer = forwardRef<MapContainerRef, MapContainerProps>(
  (
    {selectedPlaces = [], itinerary = null, activeStopIndex = 0, onMarkerPress, onLocationUpdate},
    ref,
  ) => {
    const cameraRef = useRef<Mapbox.Camera>(null);
    const colorScheme = useColorScheme();

    useImperativeHandle(ref, () => ({
      flyTo: (coordinates: [number, number], zoom = 15) => {
        cameraRef.current?.setCamera({
          centerCoordinate: coordinates,
          zoomLevel: zoom,
          animationDuration: 800,
        });
      },
      fitBounds: (
        ne: [number, number],
        sw: [number, number],
        padding = [100, 100, 300, 100],
      ) => {
        cameraRef.current?.fitBounds(ne, sw, padding, 1000);
      },
    }));

    const mapStyle =
      colorScheme === 'dark'
        ? Mapbox.StyleURL.Dark
        : Mapbox.StyleURL.Street;

    return (
      <Mapbox.MapView
        style={styles.map}
        styleURL={mapStyle}
        compassEnabled
        logoEnabled={false}
        scaleBarEnabled={false}
        attributionPosition={{bottom: 8, left: 8}}>
        <Mapbox.Camera
          ref={cameraRef}
          defaultSettings={{
            centerCoordinate: PARIS_CENTER,
            zoomLevel: DEFAULT_ZOOM,
          }}
          animationDuration={0}
        />
        <Mapbox.UserLocation
          visible
          onUpdate={onLocationUpdate}
          androidRenderMode="compass"
          showsUserHeadingIndicator={Platform.OS === 'ios'}
        />

        {/* Selection mode markers */}
        {!itinerary &&
          selectedPlaces.map((place, index) => (
            <PlaceMarker key={place.id} place={place} index={index} />
          ))}

        {/* Itinerary mode: route polylines + stop markers */}
        {itinerary?.routes.map((segment, index) => (
          <RoutePolyline
            key={`route-${index}`}
            segment={segment}
            index={index}
          />
        ))}
        {itinerary?.stops.map(stop => (
          <StopMarker
            key={stop.id}
            stop={stop}
            isActive={stop.order - 1 === activeStopIndex}
            onPress={() => onMarkerPress?.(stop.order - 1)}
          />
        ))}
      </Mapbox.MapView>
    );
  },
);

MapContainer.displayName = 'MapContainer';

const styles = StyleSheet.create({
  map: {
    flex: 1,
  },
});

export default MapContainer;
