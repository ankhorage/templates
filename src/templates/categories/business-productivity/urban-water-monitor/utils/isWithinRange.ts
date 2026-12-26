import { MEASUREMENTS } from '../constants/measurements.js';
import type { DemoMeasurementKey, DemoSite } from '../types/demoSite.js';

/*** Check one recorded reading against its reference range; absent readings return undefined. */
export function isWithinRange(site: DemoSite, key: DemoMeasurementKey): boolean | undefined {
  const value = site[key];
  const measurement = MEASUREMENTS.find((candidate) => candidate.key === key);
  if (value === undefined || measurement === undefined) return undefined;
  return value >= measurement.min && value <= measurement.max;
}
