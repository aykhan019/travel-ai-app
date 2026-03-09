import React, {forwardRef, useImperativeHandle, useRef} from 'react';
import {StyleSheet, Platform, Text, useColorScheme, View} from 'react-native';
import Mapbox from '@rnmapbox/maps';
import type {SelectedPlace} from '../../types/places';
import type {MapboxLocation} from '../../hooks/useLocation';
import type {ItineraryContract, RouteSegment, TravelMode} from '../../types/itinerary';
import type {NavLeg, NavTransportMode} from '../../store/useNavStore';
import PlaceMarker from './PlaceMarker';
import StopMarker from './StopMarker';
import RoutePolyline from './RoutePolyline';

const NAV_MODE_TO_TRAVEL: Record<NavTransportMode, TravelMode> = {
  walking: 'walk',
  driving: 'drive',
  transit: 'transit',
};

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

interface NavLegRender {
  leg: NavLeg;
  mode: NavTransportMode;
}

interface MapContainerProps {
  selectedPlaces?: SelectedPlace[];
  itinerary?: ItineraryContract | null;
  activeStopIndex?: number;
  userLocation?: [number, number];
  previewRoute?: RouteSegment | null;
  onMarkerPress?: (index: number) => void;
  onLocationUpdate?: (location: MapboxLocation) => void;
  navLegs?: NavLegRender[];
  navWaypoint?: [number, number] | null;
  navDestination?: [number, number] | null;
  followUser?: boolean;
}

const MapContainer = forwardRef<MapContainerRef, MapContainerProps>(
  (
    {selectedPlaces = [], itinerary = null, activeStopIndex = 0, userLocation, previewRoute, onMarkerPress, onLocationUpdate, navLegs, navWaypoint, navDestination, followUser},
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
          animationDuration={followUser ? 500 : 0}
          followUserLocation={followUser}
          followZoomLevel={followUser ? 16 : undefined}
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

        {/* Navigation mode: route polylines */}
        {navLegs?.map((item, i) => (
          <RoutePolyline
            key={`nav-leg-${i}`}
            segment={{
              fromStopId: `nav-${i}`,
              toStopId: `nav-${i + 1}`,
              mode: NAV_MODE_TO_TRAVEL[item.mode],
              durationMinutes: item.leg.durationMinutes,
              distanceMeters: item.leg.distanceMeters,
              geometry: item.leg.geometry,
            }}
            index={`nav-${i}`}
          />
        ))}

        {/* Navigation waypoint marker (restaurant) */}
        {navWaypoint &&
          Number.isFinite(navWaypoint[0]) &&
          Number.isFinite(navWaypoint[1]) && (
          <Mapbox.MarkerView
            id="nav-waypoint-marker"
            coordinate={navWaypoint}
            anchor={{x: 0.5, y: 1}}>
            <View style={styles.waypointMarker}>
              <Text style={styles.waypointMarkerText}>🍴</Text>
            </View>
          </Mapbox.MarkerView>
        )}

        {/* Navigation destination marker */}
        {navDestination &&
          Number.isFinite(navDestination[0]) &&
          Number.isFinite(navDestination[1]) && (
          <Mapbox.MarkerView
            id="nav-destination-marker"
            coordinate={navDestination}
            anchor={{x: 0.5, y: 1}}>
            <View style={styles.destMarker}>
              <Text style={styles.destMarkerText}>📍</Text>
            </View>
          </Mapbox.MarkerView>
        )}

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
  waypointMarker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F59E0B',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  waypointMarkerText: {fontSize: 18},
  destMarker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  destMarkerText: {fontSize: 18},
});

export default MapContainer;
