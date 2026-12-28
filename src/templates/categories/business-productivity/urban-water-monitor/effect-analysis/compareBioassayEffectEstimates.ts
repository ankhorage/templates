import type {
  UwmBioassayEffectComparison,
  UwmBioassayMeasurement,
  UwmBioassayRecord,
  UwmEffectModelEstimate,
} from './types/effectAnalysis.js';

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

/*** Accept only a reported finite effect value whose quality status is accepted. */
function isQuantifiedAcceptedBioassay(
  bioassay: UwmBioassayRecord,
): bioassay is UwmBioassayRecord & { readonly value: number; readonly unit: string } {
  return (
    bioassay.value_state === 'quantified' &&
    bioassay.quality_status === 'accepted' &&
    bioassay.unit !== undefined &&
    Number.isFinite(bioassay.value)
  );
}

/*** Require the assay, endpoint, method, source sample, interval, and units to agree exactly. */
function isComparable(
  measurement: UwmBioassayMeasurement,
  estimate: UwmEffectModelEstimate,
): boolean {
  const { bioassay, sample } = measurement;
  return (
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
