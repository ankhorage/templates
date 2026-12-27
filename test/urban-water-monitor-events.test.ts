import { expect, test } from 'bun:test';

import type { BindingExpression } from '@ankhorage/contracts';

import { resolveTemplate, validateTemplateManifest } from '../src/index.js';
import createUrbanWaterMonitorDatabase from '../src/templates/categories/business-productivity/urban-water-monitor/createUrbanWaterMonitorDatabase.js';
import assessUwmEvent from '../src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/assessUwmEvent.js';
import compareUwmModelEstimates from '../src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/compareUwmModelEstimates.js';
import createUwmEventCandidates from '../src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/createUwmEventCandidates.js';
import createUwmEventMonitoring from '../src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/createUwmEventMonitoring.js';
import rankUwmSamplingLocations from '../src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/rankUwmSamplingLocations.js';
import type {
  UwmEventRecord,
  UwmSourceObservation,
} from '../src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/types/eventMonitoring.js';

/** Build one quantified rainfall record at a given minute. */
function rain(id: string, minute: string, value = 1): UwmSourceObservation {
  return {
    id,
    location_id: 'gauge',
    parameter: 'rainfall',
    evidence_class: 'measured',
    value_state: 'quantified',
    value,
    unit: 'mm',
    measured_at: `2026-05-01T10:${minute}:00Z`,
  };
}

const event: UwmEventRecord = {
  catchment_id: 'north',
  evidence_class: 'measured',
  id: 'storm',
  infrastructure_id: 'cso',
  kind: 'rainfall',
  location_id: 'gauge',
  started_at: '2026-05-01T10:00:00Z',
};

/** Operations the authorized host of `@ankhorage/projects` adds to this database API. */
const HOST_OPERATION_IDS = [
  'projects.uwm.events.candidates',
  'projects.uwm.events.evidence',
  'projects.uwm.measurements.compare',
];

const window = { basis: 'study protocol', minutesAfter: 60, minutesBefore: 0 };

/** Return the names of the declared list query parameters for one UWM endpoint. */
function listParameterNames(
  api: ReturnType<typeof createUrbanWaterMonitorDatabase>['api'],
  resource: 'environmental_observation' | 'event',
): readonly string[] {
  const endpoint = Object.values(api.endpoints).find((candidate) => candidate.id === resource);
  return (
    Object.values(endpoint?.operations ?? {})
      .find((operation) => operation.id === `${resource}.list`)
      ?.request?.parameters?.map(({ name }) => name) ?? []
  );
}

/** Return the object query fields for one named event-monitoring loader. */
function loaderQueryFields(
  feature: ReturnType<typeof createUwmEventMonitoring>,
  screenId: string,
  result: string,
): Readonly<Record<string, BindingExpression>> | undefined {
  const query = Object.values(feature.screens)
    .find((screen) => screen.id === screenId)
    ?.dataLoaders?.find((loader) => loader.result === result)?.input?.query;
  return query !== undefined && 'kind' in query && query.kind === 'object'
    ? query.fields
    : undefined;
}

test('candidates follow stated thresholds and gaps and never infer an overflow from rainfall', () => {
  const candidates = createUwmEventCandidates(
    [
      rain('a', '00'),
      rain('b', '10'),
      rain('c', '50'),
      rain('zero', '20', 0),
      { ...rain('rejected', '30'), quality_status: 'rejected' },
      { ...rain('unknown', '31'), value_state: 'unknown' },
    ],
    [
      {
        kind: 'rainfall',
        parameter: 'rainfall',
        above: 0,
        unit: 'mm',
        maximumGapMinutes: 15,
        basis: 'b',
      },
      { kind: 'overflow', above: 0, unit: 'mm', maximumGapMinutes: 15, basis: 'b' },
    ],
  );

  expect(candidates.map(({ kind, provenance }) => [kind, provenance.observation_ids])).toEqual([
    ['rainfall', ['a', 'b']],
    ['rainfall', ['c']],
  ]);
  expect(candidates[0]).toMatchObject({
    started_at: '2026-05-01T10:00:00Z',
    ended_at: '2026-05-01T10:10:00Z',
    evidence_class: 'measured',
  });
});

test('assessment separates documented, modelled and missing overflow evidence', () => {
  const assess = (events: readonly UwmEventRecord[]) =>
    assessUwmEvent({
      event,
      events,
      samples: [
        { event_id: 'storm', id: 'linked', location_id: 'gauge' },
        { collected_at: '2026-05-01T10:30:00Z', id: 'nearby', location_id: 'gauge' },
        { collected_at: '2026-05-02T10:30:00Z', id: 'late', location_id: 'gauge' },
      ],
      observations: [rain('a', '00')],
      estimates: [
        {
          event_id: 'storm',
          id: 'm',
          model_name: 'n',
          model_version: '1',
          parameter: 'x',
          unit: 'u',
          value: 1,
        },
      ],
      window,
    });
  const overflow: UwmEventRecord = { ...event, id: 'o', kind: 'overflow' };

  expect(assess([])).toMatchObject({
    timeStatus: 'measured',
    overflow: 'not_documented',
    linkedSampleIds: ['linked'],
    timeWindowSampleIds: ['nearby'],
    measurementIds: ['a'],
    missing: ['Event end time', 'Documented overflow record'],
    uncertainty: ['Model estimate m states no uncertainty'],
  });
  expect(assess([{ ...overflow, evidence_class: 'modelled' }]).overflow).toBe('modelled_only');
  expect(assess([{ ...overflow, evidence_class: 'observed' }]).overflow).toBe('documented');
  expect(assess([{ ...overflow, infrastructure_id: 'other' }]).overflow).toBe('not_documented');
});

test('sampling priorities state their reason and put unsampled points first within a tier', () => {
  const ranked = rankUwmSamplingLocations(
    event,
    [
      { id: 'far', name: 'Far', catchment_id: 'south' },
      { id: 'basin', name: 'Basin', catchment_id: 'north' },
      { id: 'gauge', name: 'Gauge' },
      { id: 'outfall', name: 'Outfall', infrastructure_id: 'cso' },
    ],
    [{ id: 's', location_id: 'gauge', event_id: 'storm' }],
  );

  expect(ranked.map(({ locationId, tier }) => [locationId, tier])).toEqual([
    ['outfall', 1],
    ['gauge', 1],
    ['basin', 2],
  ]);
  expect(ranked[0]?.reasons).toContain('No sample linked to this event yet');
});

test('model results are compared only with measurements of the same interval and unit', () => {
  const [comparison] = compareUwmModelEstimates(
    [
      {
        id: 'm',
        parameter: 'rainfall',
        value: 3,
        unit: 'mm',
        model_name: 'n',
        model_version: '1',
        location_id: 'gauge',
        interval_start: '2026-05-01T10:00:00Z',
        interval_end: '2026-05-01T10:15:00Z',
      },
    ],
    [
      rain('a', '00'),
      { ...rain('nd', '05'), value_state: 'non_detect', value: undefined as never },
      rain('outside', '30'),
      { ...rain('unit', '01'), unit: 'in' },
    ],
  );

  expect(comparison?.measurements).toEqual([
    { observationId: 'a', valueState: 'quantified', measured: 1, difference: -2 },
    { observationId: 'nd', valueState: 'non_detect' },
  ]);
});

test('event screens compose with the database into a release-valid manifest', () => {
  const base = resolveTemplate('business_productivity', 'urban-water-monitor').createAppManifest();
  const feature = createUwmEventMonitoring();
  const { api, dataSources } = createUrbanWaterMonitorDatabase();
  const manifest = {
    ...base,
    screens: { ...base.screens, ...feature.screens },
    dataBindings: { ...base.dataBindings, ...feature.dataBindings },
    navigator: { ...base.navigator, routes: [...base.navigator.routes, ...feature.routes] },
    infra: { ...base.infra, apis: { [api.id]: api } },
    dataSources,
  };
  const operationIds = Object.values(api.endpoints).flatMap(({ operations }) =>
    Object.keys(operations),
  );
  const serialized = JSON.stringify(feature);

  expect(validateTemplateManifest(manifest, 'release')).toMatchObject({
    status: 'ready',
    diagnostics: [],
  });
  expect(Object.keys(feature.screens).filter((id) => id in base.screens)).toEqual([]);
  expect(JSON.parse(serialized)).toEqual(feature);
  for (const [, operationId] of serialized.matchAll(/api\.urban-water-monitor\.([a-z_.]+)/g)) {
    expect([...operationIds, ...HOST_OPERATION_IDS]).toContain(operationId ?? '');
  }
});

test('event screens declare only recorded event bounds for their time-window reads', () => {
  const feature = createUwmEventMonitoring();
  const { api } = createUrbanWaterMonitorDatabase();

  expect(listParameterNames(api, 'event')).toContain('filter[started_at][gte]');
  expect(listParameterNames(api, 'event')).toContain('filter[ended_at][lte]');
  expect(listParameterNames(api, 'environmental_observation')).toContain(
    'filter[measured_at][gte]',
  );
  expect(listParameterNames(api, 'environmental_observation')).toContain(
    'filter[measured_at][lte]',
  );
  expect(
    loaderQueryFields(feature, 'monitoring-event-detail', 'uwmEvents.overflows'),
  ).toMatchObject({
    'filter[started_at][gte]': {
      capability: 'api.urban-water-monitor.event.get',
      path: 'data.started_at',
    },
    'filter[ended_at][lte]': {
      capability: 'api.urban-water-monitor.event.get',
      path: 'data.ended_at',
    },
  });
  expect(loaderQueryFields(feature, 'monitoring-event-risk', 'uwmEvents.context')).toMatchObject({
    'filter[started_at][gte]': {
      capability: 'api.urban-water-monitor.event.get',
      path: 'data.started_at',
    },
    'filter[ended_at][lte]': {
      capability: 'api.urban-water-monitor.event.get',
      path: 'data.ended_at',
    },
  });
  expect(
    loaderQueryFields(feature, 'monitoring-event-results', 'uwmEvents.measurements'),
  ).toMatchObject({
    'filter[measured_at][gte]': {
      capability: 'api.urban-water-monitor.event.get',
      path: 'data.started_at',
    },
    'filter[measured_at][lte]': {
      capability: 'api.urban-water-monitor.event.get',
      path: 'data.ended_at',
    },
  });
});
