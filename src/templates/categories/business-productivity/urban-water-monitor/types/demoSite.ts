type DemoSiteKind = 'issues' | 'monitoring' | 'projects';

type DemoSiteMarker = 'drop' | 'good' | 'neutral' | 'warning';

export type DemoMeasurementKey = 'nitrate' | 'oxygen' | 'ph' | 'turbidity';

/** One deterministic demonstration site; a measurement is absent when none was recorded. */
export interface DemoSite {
  readonly id: string;
  readonly kind: DemoSiteKind;
  readonly marker: DemoSiteMarker;
  readonly name: string;
  readonly area: string;
  readonly address: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly updated: string;
  readonly description: string;
  /** Illustrative 0–100 site score; only monitoring sites carry one. */
  readonly score?: number;
  readonly ph?: number;
  readonly turbidity?: number;
  readonly oxygen?: number;
  readonly nitrate?: number;
}
