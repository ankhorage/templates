import type {
  UwmEventRecord,
  UwmLocationRecord,
  UwmSampleRecord,
} from './types/eventMonitoring.js';

/*** Order candidate sampling locations by stated relations to the event, not by a risk score. */
export default function rankUwmSamplingLocations(
  event: UwmEventRecord,
  locations: readonly UwmLocationRecord[],
  samples: readonly UwmSampleRecord[],
) {
  const sampled = new Set(
    samples.filter((sample) => sample.event_id === event.id).map(({ location_id }) => location_id),
  );
  return locations
    .flatMap((location) => {
      const relation = resolveRelation(event, location);
      if (relation === undefined) return [];
      const hasSample = sampled.has(location.id);
      return [
        {
          locationId: location.id,
          name: location.name,
          tier: relation.tier,
          hasSample,
          reasons: [
            relation.reason,
            hasSample
              ? 'A sample is already linked to this event'
              : 'No sample linked to this event yet',
          ],
        },
      ];
    })
    .sort(
      (left, right) =>
        left.tier - right.tier ||
        Number(left.hasSample) - Number(right.hasSample) ||
        left.name.localeCompare(right.name),
    );
}

/*** Name the closest recorded relation between a location and the event. */
function resolveRelation(
  event: UwmEventRecord,
  location: UwmLocationRecord,
): { readonly tier: 1 | 2; readonly reason: string } | undefined {
  if (location.id === event.location_id) return { tier: 1, reason: 'Recorded event location' };
  if (
    event.infrastructure_id !== undefined &&
    location.infrastructure_id === event.infrastructure_id
  ) {
    return { tier: 1, reason: 'Sampling point at the event infrastructure' };
  }
  return event.catchment_id !== undefined && location.catchment_id === event.catchment_id
    ? { tier: 2, reason: 'Sampling point in the event catchment' }
    : undefined;
}
