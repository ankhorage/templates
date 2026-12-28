import type {
  UwmBioassayEffectComparison,
  UwmBioassayMeasurement,
  UwmEffectModelEstimate,
} from './types/effectAnalysis.js';
import { isQuantifiedAcceptedBioassay } from './isQuantifiedAcceptedBioassay.js';
import { isValidEffectSample } from './isValidEffectSample.js';

/***
 * Return model candidates comparable to one accepted quantified bioassay without changing either
 * the measured or modelled record.
 */
export function compareBioassayEffectEstimates(
  measurement: UwmBioassayMeasurement,
  estimates: readonly UwmEffectModelEstimate[],
): readonly UwmBioassayEffectComparison[] {
  const { bioassay } = measurement;
  if (!isQuantifiedAcceptedBioassay(bioassay)) return [];
  return estimates
    .filter((estimate) => isComparable(measurement, estimate))
    .map((estimate) => ({ measurement, estimate, difference: bioassay.value - estimate.value }));
}

/*** Require the assay, endpoint, method, source sample, interval, and units to agree exactly. */
function isComparable(
  measurement: UwmBioassayMeasurement,
  estimate: UwmEffectModelEstimate,
): boolean {
  const { bioassay, sample } = measurement;
  return (
    isValidEffectSample(sample) &&
    isValidEffectSample(estimate.sample) &&
    hasCompleteEffectEstimateIdentity(estimate) &&
    bioassay.assay_name === estimate.model.assay_name &&
    bioassay.effect_endpoint === estimate.model.effect_endpoint &&
    bioassay.method === estimate.model.method &&
    bioassay.unit === estimate.model.output_unit &&
    bioassay.sample_id === sample.id &&
    sample.id === estimate.sample.id &&
    sample.interval_start === estimate.sample.interval_start &&
    sample.interval_end === estimate.sample.interval_end &&
    Number.isFinite(estimate.value)
  );
}

/*** Require the calibrated estimate's versioned model identity and measurement units. */
function hasCompleteEffectEstimateIdentity(estimate: UwmEffectModelEstimate): boolean {
  return [
    estimate.model.id,
    estimate.model.version,
    estimate.model.assay_name,
    estimate.model.effect_endpoint,
    estimate.model.method,
    estimate.model.output_unit,
    estimate.model.calibration_provenance,
    estimate.input_name,
    estimate.input_unit,
  ].every((value) => value.trim().length > 0);
}
