import type { MapPolygon, MapPolyline } from '@ankhorage/zora';

import type { CatchmentGeometry } from '../types/catchmentGeometry.js';

const ROLE_COLORS = {
  catchment: 'primary',
  drainage: 'info',
  infrastructure: 'success',
} as const;

/*** Project supplied geometries onto the published Map polygon and polyline contracts. */
export function createCatchmentOverlays(geometries: readonly CatchmentGeometry[]): {
  readonly polygons: readonly MapPolygon[];
  readonly polylines: readonly MapPolyline[];
} {
  return {
    polygons: geometries.filter(({ shape }) => shape === 'area').map(toPolygon),
    polylines: geometries.filter(({ shape }) => shape === 'line').map(toPolyline),
  };
}

/*** Draw an area with a transparent fill so markers and the basemap stay readable. */
function toPolygon(geometry: CatchmentGeometry): MapPolygon {
  return {
    id: geometry.id,
    coordinates: geometry.coordinates,
    fill: { color: { color: toColor(geometry), step: 500, alpha: 0.18 } },
    line: { color: { color: toColor(geometry), step: 700, alpha: 0.9 }, width: 2 },
  };
}

/*** Draw a path without a fill; drainage routes are the widest lines. */
function toPolyline(geometry: CatchmentGeometry): MapPolyline {
  return {
    id: geometry.id,
    coordinates: geometry.coordinates,
    line: {
      color: { color: toColor(geometry), step: 700, alpha: 0.9 },
      width: geometry.role === 'drainage' ? 4 : 3,
    },
  };
}

/*** Keep modelled geometry visually distinct from recorded geometry of any role. */
function toColor({ evidence, role }: CatchmentGeometry) {
  return evidence === 'modelled' ? 'warning' : ROLE_COLORS[role];
}
