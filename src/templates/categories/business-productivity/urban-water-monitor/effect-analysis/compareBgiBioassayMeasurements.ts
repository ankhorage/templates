import type {
  UwmBgiBioassayComparison,
  UwmBgiBioassayMeasurement,
  UwmBioassayRecord,
} from './types/effectAnalysis.js';

/***
 * Compare paired BGI influent and effluent bioassays only on an identical documented basis.
 * The result is an effect difference, never a pollutant-removal or treatment-efficacy prediction.
 */
export function compareBgiBioassayMeasurements(
  influent: UwmBgiBioassayMeasurement,
  effluent: UwmBgiBioassayMeasurement,
): UwmBgiBioassayComparison | undefined {
  if (
    !isQuantifiedAcceptedBioassay(influent.bioassay) ||
    !isQuantifiedAcceptedBioassay(effluent.bioassay)
  ) {
    return undefined;
  }
  if (!isComparablePair(influent, effluent)) return undefined;
  const difference = effluent.bioassay.value - influent.bioassay.value;
  return {
    influent,
    effluent,
    difference,
    relative_difference: difference / influent.bioassay.value,
  };
}

/*** Require quantified accepted results, distinct pair roles, and one shared coverage and flow basis. */
function isComparablePair(
  influent: UwmBgiBioassayMeasurement,
  effluent: UwmBgiBioassayMeasurement,
): influent is UwmBgiBioassayMeasurement & { readonly bioassay: QuantifiedBioassay } {
  return (
    isQuantifiedAcceptedBioassay(influent.bioassay) &&
    isQuantifiedAcceptedBioassay(effluent.bioassay) &&
    influent.pairing.role === 'influent' &&
    effluent.pairing.role === 'effluent' &&
    influent.pairing.pair_id === effluent.pairing.pair_id &&
    influent.pairing.sample.id === influent.bioassay.sample_id &&
    effluent.pairing.sample.id === effluent.bioassay.sample_id &&
    influent.pairing.sample.interval_start === effluent.pairing.sample.interval_start &&
    influent.pairing.sample.interval_end === effluent.pairing.sample.interval_end &&
    hasPairingBasis(influent) &&
    hasPairingBasis(effluent) &&
    influent.pairing.coverage_basis === effluent.pairing.coverage_basis &&
    influent.pairing.flow_basis === effluent.pairing.flow_basis &&
    influent.bioassay.assay_name === effluent.bioassay.assay_name &&
    influent.bioassay.effect_endpoint === effluent.bioassay.effect_endpoint &&
    influent.bioassay.method === effluent.bioassay.method &&
    influent.bioassay.unit === effluent.bioassay.unit &&
    influent.bioassay.value !== 0
  );
}

/*** Reject empty pairing metadata because matching absent evidence is not a shared basis. */
function hasPairingBasis(measurement: UwmBgiBioassayMeasurement): boolean {
  return (
    measurement.pairing.pair_id !== '' &&
    measurement.pairing.coverage_basis !== '' &&
    measurement.pairing.flow_basis !== '' &&
    measurement.pairing.sample.interval_start !== '' &&
    measurement.pairing.sample.interval_end !== ''
  );
}

type QuantifiedBioassay = UwmBioassayRecord & { readonly value: number; readonly unit: string };

/*** Keep censored, missing, rejected, invalid, and zero-baseline values out of percentage arithmetic. */
function isQuantifiedAcceptedBioassay(bioassay: UwmBioassayRecord): bioassay is QuantifiedBioassay {
  return (
    bioassay.value_state === 'quantified' &&
    bioassay.quality_status === 'accepted' &&
    bioassay.unit !== undefined &&
    Number.isFinite(bioassay.value)
  );
}
