/**
 * MapContainer — full-screen Mapbox map with camera, markers, routes.
 * Uses the native LocationPuck for user position (avoids turf coordinate crash).
 *
 * Trip mode additions:
 *  • Visited stops show a green checkmark instead of a numbered pin.
 *  • The current leg's marker pulses / highlights.
 *  • User heading indicator is always shown during trip.
 */
import React, {forwardRef, useImperativeHandle, useRef} from 'react';
import {StyleSheet, Platform, useColorScheme} from 'react-native';
import Mapbox from '@rnmapbox/maps';
import {DEFAULT_CENTER, DEFAULT_ZOOM} from '../../config/constants';
import type {Place, LngLat} from '../../models/Location';
import type {ComputedRoute} from '../../models/Route';
import type {MapboxLocationEvent} from '../../hooks/useLocation';
import type {MapStyle} from '../../store/useSettingsStore';
import PlaceMarker from './PlaceMarker';
import RoutePolyline from './RoutePolyline';

export interface MapContainerRef {
  flyTo: (coordinates: LngLat, zoom?: number) => void;
  fitBounds: (ne: LngLat, sw: LngLat, padding?: number[]) => void;
}

interface Props {
  selectedPlaces?: Place[];
  route?: ComputedRoute | null;
  onLocationUpdate?: (loc: MapboxLocationEvent) => void;
  onMarkerPress?: (index: number) => void;
  /** True when the user is in active trip/navigation mode. */
  tripActive?: boolean;
  /** Indices of stops that have been visited during the trip. */
  visitedStopIndices?: number[];
  /** Index of the leg the user is currently navigating. */
  currentLegIndex?: number;
  /** Map style preference from settings. */
  mapStylePref?: MapStyle;
  /** Show traffic layer on the map. */
  showTraffic?: boolean;
}

const MapContainer = forwardRef<MapContainerRef, Props>(
  (
    {
      selectedPlaces = [],
      route = null,
      onLocationUpdate,
      onMarkerPress,
      tripActive = false,
      visitedStopIndices = [],
      currentLegIndex,
      mapStylePref = 'streets',
      showTraffic = false,
    },
    ref,
  ) => {
    const cameraRef = useRef<Mapbox.Camera>(null);
    const isDark = useColorScheme() === 'dark';

    useImperativeHandle(ref, () => ({
      flyTo: (coordinates: LngLat, zoom = 14) => {
        cameraRef.current?.setCamera({
          centerCoordinate: coordinates,
          zoomLevel: zoom,
          animationDuration: 800,
        });
      },
      fitBounds: (ne: LngLat, sw: LngLat, padding = [100, 60, 460, 60]) => {
        // 1200 ms gives a smooth, deliberate zoom-out that feels intentional
        cameraRef.current?.fitBounds(ne, sw, padding, 1200);
      },
    }));

    /* Resolve Mapbox style URL from user preference + dark mode */
    let mapStyle: string;
    if (mapStylePref === 'satellite') {
      mapStyle = Mapbox.StyleURL.SatelliteStreet;
    } else if (mapStylePref === 'outdoors') {
      mapStyle = isDark
        ? Mapbox.StyleURL.Dark
        : Mapbox.StyleURL.Outdoors || 'mapbox://styles/mapbox/outdoors-v12';
    } else {
      mapStyle = isDark ? Mapbox.StyleURL.Dark : Mapbox.StyleURL.Street;
    }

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
          centerCoordinate={DEFAULT_CENTER}
          zoomLevel={DEFAULT_ZOOM}
          defaultSettings={{
            centerCoordinate: DEFAULT_CENTER,
            zoomLevel: DEFAULT_ZOOM,
          }}
          animationDuration={0}
        />

        {/* Native location puck — no JS-side coordinate validation */}
        {onLocationUpdate && (
          <Mapbox.UserLocation
            visible
            animated={false}
            onUpdate={onLocationUpdate}
            androidRenderMode="compass"
            showsUserHeadingIndicator={Platform.OS === 'ios' || tripActive}
          />
        )}

        {/* Route polylines */}
        {route?.legs.map((leg, i) => (
          <RoutePolyline
            key={`leg-${i}`}
            leg={leg}
            index={i}
            dimmed={tripActive && visitedStopIndices.includes(i)}
          />
        ))}

        {/* Place markers */}
        {selectedPlaces.map((place, index) => (
          <PlaceMarker
            key={place.id}
            place={place}
            index={index}
            onPress={() => onMarkerPress?.(index)}
            visited={tripActive && visitedStopIndices.includes(index)}
            isCurrent={tripActive && index === currentLegIndex}
          />
        ))}
      </Mapbox.MapView>
    );
  },
);

MapContainer.displayName = 'MapContainer';

const styles = StyleSheet.create({
  map: {flex: 1},
});

export default MapContainer;
