import { expect, test } from 'bun:test';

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

const window = { basis: 'study protocol', minutesAfter: 60, minutesBefore: 0 };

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
    expect(operationIds).toContain(operationId ?? '');
  }
});
