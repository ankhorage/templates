import type {
  UwmContextWindow,
  UwmEventRecord,
  UwmModelEstimate,
  UwmSampleRecord,
  UwmSourceObservation,
} from './types/eventMonitoring.js';
import resolveUwmEventWindow from './utils/resolveUwmEventWindow.js';

interface AssessUwmEventInput {
  readonly event: UwmEventRecord;
  readonly events: readonly UwmEventRecord[];
  readonly samples: readonly UwmSampleRecord[];
  readonly observations: readonly UwmSourceObservation[];
  readonly estimates: readonly UwmModelEstimate[];
  readonly window: UwmContextWindow;
}

/*** State what the records support about one event and which evidence is absent. */
export default function assessUwmEvent(input: AssessUwmEventInput) {
  const { event, samples, observations, estimates, window } = input;
  const range = resolveUwmEventWindow(event, window);
  const linked = samples.filter((sample) => sample.event_id === event.id);
  const nearby = samples.filter(
    (sample) =>
      sample.event_id === undefined &&
      sample.location_id === event.location_id &&
      overlaps(
        sample.interval_start ?? sample.collected_at,
        sample.interval_end ?? sample.collected_at,
        range,
      ),
  );
  const measurements = observations.filter(
    (observation) =>
      observation.location_id === event.location_id &&
      observation.quality_status !== 'rejected' &&
      overlaps(
        observation.interval_start ?? observation.measured_at,
        observation.interval_end ?? observation.measured_at,
        range,
      ),
  );
  const scenarios = estimates.filter((estimate) => estimate.event_id === event.id);
  const overflow = resolveOverflowEvidence(input);
  return {
    timeStatus: event.evidence_class === 'modelled' ? 'inferred' : event.evidence_class,
    overflow,
    linkedSampleIds: linked.map(({ id }) => id),
    timeWindowSampleIds: nearby.map(({ id }) => id),
    measurementIds: measurements.map(({ id }) => id),
    scenarioIds: scenarios.map(({ id }) => id),
    missing: [
      ...(event.ended_at === undefined ? ['Event end time'] : []),
      ...(overflow === 'documented' ? [] : ['Documented overflow record']),
      ...(linked.length === 0 ? ['Sample linked to this event'] : []),
      ...(measurements.length === 0 ? ['Measurement in the context window'] : []),
    ],
    uncertainty: scenarios
      .filter(({ uncertainty }) => uncertainty === undefined)
      .map(({ id }) => `Model estimate ${id} states no uncertainty`),
    windowBasis: window.basis,
  } as const;
}

/*** Test whether a record interval touches the context window; an undated record never does. */
function overlaps(
  start: string | undefined,
  end: string | undefined,
  range: { readonly from: number; readonly to: number },
): boolean {
  return (
    start !== undefined &&
    end !== undefined &&
    Date.parse(start) <= range.to &&
    Date.parse(end) >= range.from
  );
}

/*** Only a measured or observed overflow record of the same asset and time documents an overflow. */
function resolveOverflowEvidence({
  event,
  events,
  window,
}: AssessUwmEventInput): 'documented' | 'modelled_only' | 'not_documented' {
  const range = resolveUwmEventWindow(event, window);
  const related = [event, ...events].filter(
    (candidate) =>
      candidate.kind === 'overflow' &&
      (candidate.id === event.id ||
        (candidate.infrastructure_id !== undefined &&
          candidate.infrastructure_id === event.infrastructure_id &&
          overlaps(candidate.started_at, candidate.ended_at ?? candidate.started_at, range))),
  );
  if (related.some(({ evidence_class }) => evidence_class !== 'modelled')) return 'documented';
  return related.length > 0 ? 'modelled_only' : 'not_documented';
}
