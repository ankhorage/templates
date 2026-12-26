import { DEMO_SITES } from '../constants/demoSites.js';
import { MEASUREMENTS } from '../constants/measurements.js';

import { isWithinRange } from './isWithinRange.js';

/*** Derive every dashboard figure from the fixed demonstration sites. */
export function summarizeDemoSites(): {
  readonly score: number;
  readonly monitoringSites: number;
  readonly openIssues: number;
  readonly readings: number;
  readonly withinRangePercent: number;
} {
  const monitoring = DEMO_SITES.filter((site) => site.kind === 'monitoring');
  const checks = monitoring.flatMap((site) =>
    MEASUREMENTS.map(({ key }) => isWithinRange(site, key)).filter((check) => check !== undefined),
  );
  const total = monitoring.reduce((sum, site) => sum + (site.score ?? 0), 0);
  return {
    score: Math.round(total / monitoring.length),
    monitoringSites: monitoring.length,
    openIssues: DEMO_SITES.filter((site) => site.kind === 'issues').length,
    readings: checks.length,
    withinRangePercent: Math.round((checks.filter(Boolean).length / checks.length) * 100),
  };
}
