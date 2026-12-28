import type { UwmBioassayRecord } from './types/effectAnalysis.js';

/*** Accept only a complete, reported finite bioassay result whose quality status is accepted. */
export function isQuantifiedAcceptedBioassay(
  bioassay: UwmBioassayRecord,
): bioassay is UwmBioassayRecord & { readonly value: number; readonly unit: string } {
  return (
    bioassay.value_state === 'quantified' &&
    bioassay.quality_status === 'accepted' &&
    [
      bioassay.id,
      bioassay.sample_id,
      bioassay.assay_name,
      bioassay.effect_endpoint,
      bioassay.method,
      bioassay.unit,
    ].every((value) => typeof value === 'string' && value.trim().length > 0) &&
    Number.isFinite(bioassay.value)
  );
}
