import type { UwmEffectSample } from './types/effectAnalysis.js';

/*** Accept an attributable sample only when its identity and ordered observation interval are valid. */
export function isValidEffectSample(sample: UwmEffectSample): boolean {
  const intervalStart = Date.parse(sample.interval_start);
  const intervalEnd = Date.parse(sample.interval_end);
  return (
    sample.id.trim().length > 0 &&
    Number.isFinite(intervalStart) &&
    Number.isFinite(intervalEnd) &&
    intervalStart < intervalEnd
  );
}
