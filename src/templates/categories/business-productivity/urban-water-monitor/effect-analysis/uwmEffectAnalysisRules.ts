import { compareBgiBioassayMeasurements } from './compareBgiBioassayMeasurements.js';
import { compareBioassayEffectEstimates } from './compareBioassayEffectEstimates.js';
import { predictCalibratedEffect } from './predictCalibratedEffect.js';

/*** Pure Urban Water Monitor effect-analysis rules for an authorized record-loading host. */
export const uwmEffectAnalysisRules = Object.freeze({
  compareBgiBioassayMeasurements,
  compareBioassayEffectEstimates,
  predictCalibratedEffect,
});
