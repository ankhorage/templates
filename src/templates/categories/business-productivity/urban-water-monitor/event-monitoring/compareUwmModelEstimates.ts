import type { UwmModelEstimate, UwmSourceObservation } from './types/eventMonitoring.js';

/***
 * Set model estimates beside measurements of the same parameter, unit, location and interval. A
 * difference is reported only for quantified values and never judged against a limit.
 */
export default function compareUwmModelEstimates(
  estimates: readonly UwmModelEstimate[],
  observations: readonly UwmSourceObservation[],
) {
  return estimates.map((estimate) => {
    const measurements = observations.filter((observation) => isComparable(estimate, observation));
    return {
      estimateId: estimate.id,
      model: `${estimate.model_name} ${estimate.model_version}`,
      modelled: estimate.value,
      unit: estimate.unit,
      uncertainty: estimate.uncertainty,
      measurements: measurements.map((observation) => ({
        observationId: observation.id,
        valueState: observation.value_state,
        ...(observation.value_state === 'quantified' && observation.value !== undefined
          ? { measured: observation.value, difference: observation.value - estimate.value }
          : {}),
      })),
    };
  });
}

/*** Require an explicit interval and location on the estimate before pairing a measurement. */
function isComparable(estimate: UwmModelEstimate, observation: UwmSourceObservation): boolean {
  const measuredAt = Date.parse(observation.measured_at);
  return (
    observation.parameter === estimate.parameter &&
    observation.unit === estimate.unit &&
    observation.location_id === estimate.location_id &&
    observation.quality_status !== 'rejected' &&
    estimate.interval_start !== undefined &&
    estimate.interval_end !== undefined &&
    measuredAt >= Date.parse(estimate.interval_start) &&
    measuredAt <= Date.parse(estimate.interval_end)
  );
}
