/**
 * RoutePolyline — draws a single route leg on the map as a colored line.
 * Color varies by travel mode.
 */
import React from 'react';
import Mapbox from '@rnmapbox/maps';
import {Theme} from '../../config/theme';
import type {RouteLeg} from '../../models/Route';

interface Props {
  leg: RouteLeg;
  index: number;
}

const MODE_COLORS: Record<string, string> = {
  walking: Theme.routeWalk,
  cycling: Theme.routeCycle,
  driving: Theme.routeDrive,
  'driving-traffic': Theme.routeTransit,
};

export default function RoutePolyline({leg, index}: Props) {
  if (!leg.geometry?.coordinates?.length) return null;

  const color = MODE_COLORS[leg.mode] || Theme.primary;
  const id = `route-leg-${index}`;

  return (
    <Mapbox.ShapeSource
      id={id}
      shape={{
        type: 'Feature',
        properties: {},
        geometry: leg.geometry,
      }}>
      <Mapbox.LineLayer
        id={`${id}-line`}
        style={{
          lineColor: color,
          lineWidth: 5,
          lineOpacity: 0.85,
          lineCap: 'round',
          lineJoin: 'round',
        }}
      />
    </Mapbox.ShapeSource>
  );
}
