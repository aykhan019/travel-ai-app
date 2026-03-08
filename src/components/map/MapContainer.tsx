import React, {forwardRef, useImperativeHandle, useRef} from 'react';
import {StyleSheet, Platform, useColorScheme, View} from 'react-native';
import Mapbox from '@rnmapbox/maps';
import type {SelectedPlace} from '../../types/places';
import type {MapboxLocation} from '../../hooks/useLocation';
import type {ItineraryContract, RouteSegment} from '../../types/itinerary';
import PlaceMarker from './PlaceMarker';
import StopMarker from './StopMarker';
import RoutePolyline from './RoutePolyline';

// Dev/simulator fallback: Sultanahmet, Fatih, Istanbul
const DEFAULT_CENTER: [number, number] = [28.9768, 41.0054];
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
  userLocation?: [number, number];
  previewRoute?: RouteSegment | null;
  onMarkerPress?: (index: number) => void;
  onLocationUpdate?: (location: MapboxLocation) => void;
}

const MapContainer = forwardRef<MapContainerRef, MapContainerProps>(
  (
    {selectedPlaces = [], itinerary = null, activeStopIndex = 0, userLocation, previewRoute, onMarkerPress, onLocationUpdate},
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
            centerCoordinate: DEFAULT_CENTER,
            zoomLevel: DEFAULT_ZOOM,
          }}
          animationDuration={0}
        />
        <Mapbox.UserLocation
          visible
          animated={false}
          onUpdate={onLocationUpdate}
          androidRenderMode="compass"
          showsUserHeadingIndicator={Platform.OS === 'ios'}
        />

        {/* Selection mode markers */}
        {!itinerary &&
          selectedPlaces.map((place, index) => (
            <PlaceMarker key={place.id} place={place} index={index} />
          ))}

        {/* Preview route: current location → first selected place (selection mode) */}
        {!itinerary && previewRoute && (
          <RoutePolyline
            key="route-preview"
            segment={previewRoute}
            index="preview"
          />
        )}

        {/* Initial route: user location → first stop */}
        {itinerary?.initialRoute && (
          <RoutePolyline
            key="route-initial"
            segment={itinerary.initialRoute}
            index="initial"
          />
        )}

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

        {/* User location marker (works even without GPS via fallback) */}
        {userLocation &&
          Number.isFinite(userLocation[0]) &&
          Number.isFinite(userLocation[1]) && (
          <Mapbox.MarkerView
            id="user-location-marker"
            coordinate={userLocation}
            anchor={{x: 0.5, y: 0.5}}>
            <View style={styles.userDot}>
              <View style={styles.userDotInner} />
            </View>
          </Mapbox.MarkerView>
        )}
      </Mapbox.MapView>
    );
  },
);

MapContainer.displayName = 'MapContainer';

const styles = StyleSheet.create({
  map: {
    flex: 1,
  },
  userDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(59,130,246,0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  userDotInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#3B82F6',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
});

export default MapContainer;
