import React from 'react';
import Mapbox from '@rnmapbox/maps';
import type {RouteSegment, TravelMode} from '../../types/itinerary';

interface RoutePolylineProps {
  segment: RouteSegment;
  index: number | string;
}

const ROUTE_STYLES: Record<TravelMode, {color: string; width: number; dashArray?: number[]}> = {
  walk: {color: '#3B82F6', width: 3, dashArray: [2, 3]},
  cycle: {color: '#10B981', width: 3, dashArray: [4, 3]},
  drive: {color: '#F59E0B', width: 4},
  transit: {color: '#8B5CF6', width: 4},
};

export default function RoutePolyline({segment, index}: RoutePolylineProps) {
  const style = ROUTE_STYLES[segment.mode];
  const sourceId = `route-source-${index}`;
  const layerId = `route-layer-${index}`;

  const geoJson: GeoJSON.Feature<GeoJSON.LineString> = {
    type: 'Feature',
    properties: {},
    geometry: segment.geometry,
  };

  return (
    <Mapbox.ShapeSource id={sourceId} shape={geoJson}>
      <Mapbox.LineLayer
        id={layerId}
        style={{
          lineColor: style.color,
          lineWidth: style.width,
          lineCap: 'round',
          lineJoin: 'round',
          ...(style.dashArray ? {lineDasharray: style.dashArray} : {}),
        }}
      />
    </Mapbox.ShapeSource>
  );
}
