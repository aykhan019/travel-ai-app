/**
 * RoutePolyline — animates a single route leg onto the map.
 *
 * Visual design:
 *   • Color is determined by travel mode (same across all legs of a route).
 *   • A white casing sits beneath the colored line so it pops on any map style.
 *   • Walking mode renders as a dashed line to signal "on foot".
 *
 * Draw animation:
 *   • Coordinates are revealed progressively using requestAnimationFrame.
 *   • Each leg is delayed by (index × LEG_DELAY_MS) so they draw one after
 *     another — giving a satisfying "path is being plotted" effect.
 */
import React, {useEffect, useRef, useState} from 'react';
import Mapbox from '@rnmapbox/maps';
import type {RouteLeg} from '../../models/Route';
import type {TravelMode} from '../../config/constants';
import type {LngLat} from '../../models/Location';

/* ─────────────────────────────────────────────────────────────────
   Constants
───────────────────────────────────────────────────────────────── */

/** How long each leg takes to finish drawing (ms). */
const DRAW_DURATION_MS = 700;

/**
 * How long after the previous leg started before this one begins (ms).
 * Slightly less than DRAW_DURATION_MS so there is a brief overlap —
 * the next leg starts just before the current one finishes.
 */
const LEG_DELAY_MS = 550;

/** Per-mode line color. Consistent across all legs of the same route. */
const MODE_COLOR: Record<TravelMode, string> = {
  driving:         '#2563EB', // strong blue  — fast, direct
  'transit-metro': '#7C3AED', // deep purple  — urban transit
  'transit-bus':   '#D97706', // warm amber   — visible, friendly
  cycling:         '#059669', // deep emerald — eco, active
  walking:         '#16A34A', // forest green — on-foot
};

/* ─────────────────────────────────────────────────────────────────
   Component
───────────────────────────────────────────────────────────────── */

interface Props {
  leg: RouteLeg;
  index: number;
  /** When true, the leg is drawn with reduced opacity (visited during trip). */
  dimmed?: boolean;
}

export default function RoutePolyline({leg, index, dimmed = false}: Props) {
  const allCoords: LngLat[] = leg.geometry?.coordinates ?? [];
  const [visibleCoords, setVisibleCoords] = useState<LngLat[]>([]);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (allCoords.length === 0) return;

    // Cancel any in-progress animation from a previous render
    cancelAnimationFrame(rafRef.current);
    setVisibleCoords([]);

    let startTime: number | null = null;
    const delay = index * LEG_DELAY_MS;

    const animate = (now: number) => {
      if (startTime === null) startTime = now;
      const elapsed = now - startTime - delay;

      if (elapsed < 0) {
        // Still in the delay window — show nothing yet
        rafRef.current = requestAnimationFrame(animate);
        return;
      }

      // Ease-out: fast at start, slows near the end
      const t = Math.min(elapsed / DRAW_DURATION_MS, 1);
      const eased = 1 - Math.pow(1 - t, 2); // quadratic ease-out
      const count = Math.max(2, Math.round(eased * allCoords.length));

      setVisibleCoords(allCoords.slice(0, count));

      if (t < 1) {
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    rafRef.current = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(rafRef.current);
    // leg.mode is included so the effect re-runs when switching between modes
    // that share the same Mapbox profile (e.g. walking ↔ transit-metro).
    // Without it, identical coordinates would not trigger a re-run and the
    // old layer styles (e.g. the walking dash) would stay applied.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(allCoords), index, leg.mode]);

  if (visibleCoords.length < 2) return null;

  const color = MODE_COLOR[leg.mode] ?? '#2563EB';
  const isWalking = leg.mode === 'walking';
  const id = `route-leg-${index}`;

  const shape = {
    type: 'Feature' as const,
    properties: {},
    geometry: {
      type: 'LineString' as const,
      coordinates: visibleCoords,
    },
  };

  return (
    <Mapbox.ShapeSource id={id} shape={shape}>
      {/* ── White casing — makes the line readable on any map style ── */}
      <Mapbox.LineLayer
        id={`${id}-casing`}
        style={{
          lineColor: '#FFFFFF',
          lineWidth: isWalking ? 9 : 11,
          lineOpacity: dimmed ? 0.4 : 0.95,
          lineCap: 'round',
          lineJoin: 'round',
        }}
      />

      {/* ── Colored main line ── */}
      <Mapbox.LineLayer
        id={`${id}-line`}
        style={{
          lineColor: color,
          lineWidth: isWalking ? 4 : 6,
          lineOpacity: dimmed ? 0.3 : 1,
          lineCap: 'round',
          lineJoin: 'round',
          // Dashed pattern for walking to signal "on foot"
          ...(isWalking && {lineDasharray: [0, 2.2]}),
        }}
      />
    </Mapbox.ShapeSource>
  );
}
