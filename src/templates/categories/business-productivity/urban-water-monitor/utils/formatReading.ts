import { MEASUREMENTS } from '../constants/measurements.js';
import type { DemoMeasurementKey, DemoSite } from '../types/demoSite.js';

/*** Format one recorded reading with its unit; an absent reading is never shown as a number. */
export function formatReading(site: DemoSite, key: DemoMeasurementKey): string {
  const value = site[key];
  if (value === undefined) return 'No measurement';
  const unit = MEASUREMENTS.find((measurement) => measurement.key === key)?.unit ?? '';
  return unit === '' ? value.toFixed(1) : `${value.toFixed(1)} ${unit}`;
}
