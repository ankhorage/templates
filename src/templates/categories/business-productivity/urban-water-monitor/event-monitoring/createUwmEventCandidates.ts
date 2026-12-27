import type {
  UwmCandidateRule,
  UwmEventCandidate,
  UwmSourceObservation,
} from './types/eventMonitoring.js';

/*** Derive unsaved event candidates from source records with explicit, documented rules. */
export default function createUwmEventCandidates(
  observations: readonly UwmSourceObservation[],
  rules: readonly UwmCandidateRule[],
): readonly UwmEventCandidate[] {
  return rules.flatMap((rule) => {
    const matches = observations.filter((observation) => matchesRule(observation, rule));
    const series = new Set(matches.map(seriesKey));
    return [...series].flatMap((key) =>
      groupByGap(
        matches.filter((observation) => seriesKey(observation) === key),
        rule.maximumGapMinutes,
      ).map((group) => toCandidate(group, rule)),
    );
  });
}

/*** Accept only quantified, not rejected records of the rule's parameter and unit. */
function matchesRule(observation: UwmSourceObservation, rule: UwmCandidateRule): boolean {
  return (
    observation.parameter === (rule.kind === 'overflow' ? 'overflow' : rule.parameter) &&
    observation.unit === rule.unit &&
    observation.value_state === 'quantified' &&
    observation.quality_status !== 'rejected' &&
    observation.value !== undefined &&
    observation.value > rule.above
  );
}

/*** Keep locations, evidence classes and source datasets in separate series. */
function seriesKey(observation: UwmSourceObservation): string {
  return JSON.stringify([
    observation.location_id,
    observation.evidence_class,
    observation.source_dataset_id ?? null,
  ]);
}

/*** Read the start of the interval a record covers. */
function startOf(observation: UwmSourceObservation): string {
  return observation.interval_start ?? observation.measured_at;
}

/*** Read the end of the interval a record covers. */
function endOf(observation: UwmSourceObservation): string {
  return observation.interval_end ?? observation.measured_at;
}

/*** Find the latest covered time of a group of records. */
function latestEnd(group: readonly UwmSourceObservation[]): string {
  return group
    .map(endOf)
    .reduce((latest, end) => (Date.parse(end) > Date.parse(latest) ? end : latest));
}

/*** Split one series wherever the dry or silent gap exceeds the rule's limit. */
function groupByGap(
  series: readonly UwmSourceObservation[],
  maximumGapMinutes: number,
): readonly (readonly UwmSourceObservation[])[] {
  return [...series]
    .sort((left, right) => Date.parse(startOf(left)) - Date.parse(startOf(right)))
    .reduce<readonly (readonly UwmSourceObservation[])[]>((groups, observation) => {
      const current = groups.at(-1);
      const continues =
        current !== undefined &&
        Date.parse(startOf(observation)) - Date.parse(latestEnd(current)) <=
          maximumGapMinutes * 60_000;
      return continues
        ? [...groups.slice(0, -1), [...current, observation]]
        : [...groups, [observation]];
    }, []);
}

/*** Describe one group of records as an unsaved candidate that keeps its sources and rule. */
function toCandidate(
  group: readonly UwmSourceObservation[],
  rule: UwmCandidateRule,
): UwmEventCandidate {
  const [first] = group as readonly [UwmSourceObservation, ...UwmSourceObservation[]];
  const parameter = rule.kind === 'overflow' ? 'overflow' : rule.parameter;
  return {
    kind: rule.kind,
    evidence_class: first.evidence_class,
    started_at: startOf(first),
    ended_at: latestEnd(group),
    location_id: first.location_id,
    ...(first.source_dataset_id === undefined
      ? {}
      : { source_dataset_id: first.source_dataset_id }),
    ...(first.source_record_id === undefined ? {} : { source_record_id: first.source_record_id }),
    method: `${parameter} > ${rule.above} ${rule.unit}; records at most ${rule.maximumGapMinutes} min apart`,
    provenance: { basis: rule.basis, observation_ids: group.map(({ id }) => id) },
  };
}
