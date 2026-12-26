import type { MapPolygon } from '@ankhorage/zora';

/**
 * One available catchment, drainage or infrastructure geometry supplied by the composing host.
 * `recorded` geometry documents an existing extent or path; `modelled` geometry is a derived estimate.
 */
export interface CatchmentGeometry {
  readonly id: string;
  readonly name: string;
  readonly role: 'catchment' | 'drainage' | 'infrastructure';
  readonly shape: 'area' | 'line';
  readonly evidence: 'recorded' | 'modelled';
  readonly coordinates: MapPolygon['coordinates'];
}
