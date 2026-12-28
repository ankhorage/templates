import { expect, test } from 'bun:test';

import {
  createRuntimeEventOperationBindingContext,
  createRuntimeMemoryStateAdapter,
  executeRuntimeBindingInvocation,
  resolveRuntimeBindingExpressionSync,
} from '@ankhorage/runtime';

import createAppManifest from '../src/templates/categories/business-productivity/urban-water-monitor/createAppManifest.js';
import { createUrbanWaterMonitorOfficialEnvironmentalDataSources } from '../src/templates/categories/business-productivity/urban-water-monitor/createOfficialEnvironmentalDataSources.js';
import { uwmEventRules } from '../src/templates/categories/business-productivity/urban-water-monitor/event-monitoring/uwmEventRules.js';

import { isBindingInvocation } from './fixtures/isBindingInvocation.js';

const manifest = createAppManifest();
const bindings = manifest.dataBindings ?? {};

/** Run one configured radar button against the Runtime binding evaluator. */
async function invokeRadarAsync(id: 'radar-record' | 'radar-retrieve') {
  const [event] =
    (id === 'radar-record' ? bindings['radar-record'] : bindings['radar-retrieve'])?.events
      ?.press ?? [];
  if (!event || !isBindingInvocation(event.target)) throw new Error('Expected radar action.');
  const stateAdapter = createRuntimeMemoryStateAdapter({
    initialState: {
      urbanWater: {
        radar: {
          locationId: '11111111-1111-1111-1111-111111111111',
          product: 'precip',
          sourceDatasetId: '22222222-2222-2222-2222-222222222222',
          timeEnd: '2026-12-28T11:00:00Z',
          timeStart: '2026-12-28T10:00:00Z',
        },
      },
    },
  });
  const calls: { capability: string; input: unknown }[] = [];
  await executeRuntimeBindingInvocation(event.target, {
    stateAdapter,
    executeCapability: ({ capability, input }) => {
      calls.push({ capability, input });
      return Promise.resolve({ ok: true, data: { data: [] } });
    },
  });
  return calls[0];
}

/** Evaluate the visible cell state without converting missing values into zero. */
function renderStatus(status: 'invalid' | 'measured' | 'missing' | 'undetect' | 'zero'): unknown {
  const expression = bindings['radar-reading-value']?.props?.text?.value;
  if (!expression) throw new Error('Expected radar value binding.');
  const value = {
    status,
    ...(status === 'measured' ? { raw: 25, value: 2.5 } : {}),
    ...(status === 'zero' ? { raw: 0, value: 0 } : {}),
  };
  return resolveRuntimeBindingExpressionSync(expression, {
    context: {
      radarObservation: {
        unit: 'mm/h',
        sample: { value },
      },
    },
  });
}

test('STAC radar discovery remains metadata while the published host operations are registered', () => {
  const discovery =
    createUrbanWaterMonitorOfficialEnvironmentalDataSources().bindings['meteoswiss-radar'];
  expect(discovery).toMatchObject({
    capability: 'api.meteoswiss-stac.radar-day.get',
    evidenceClass: 'source-metadata',
    targetOperation: 'api.urban-water-monitor.source_dataset.create',
  });
  const capabilities = manifest.requires?.capabilities?.map(({ capability }) => capability);
  expect(capabilities).toContain('projects.uwm.radar.retrieve');
  expect(capabilities).toContain('projects.uwm.radar.record');
  expect(manifest.navigator.routes.some(({ path }) => path === '/map/radar')).toBe(true);
});

test('retrieval sends the selected monitoring location, product and UTC window', async () => {
  expect(await invokeRadarAsync('radar-retrieve')).toEqual({
    capability: 'api.urban-water-monitor.projects.uwm.radar.retrieve',
    input: {
      body: {
        locationId: '11111111-1111-1111-1111-111111111111',
        product: 'precip',
        timeEnd: '2026-12-28T11:00:00Z',
        timeStart: '2026-12-28T10:00:00Z',
      },
    },
  });
});

test('recording passes the actual selected source dataset identity', async () => {
  expect(await invokeRadarAsync('radar-record')).toEqual({
    capability: 'api.urban-water-monitor.projects.uwm.radar.record',
    input: {
      body: {
        locationId: '11111111-1111-1111-1111-111111111111',
        product: 'precip',
        sourceDatasetId: '22222222-2222-2222-2222-222222222222',
        timeEnd: '2026-12-28T11:00:00Z',
        timeStart: '2026-12-28T10:00:00Z',
      },
    },
  });
});

test('sample states keep measured, zero, missing, undetect and invalid apart', () => {
  expect(renderStatus('measured')).toContain('2.5 mm/h');
  expect(renderStatus('zero')).toContain('zero: 0 mm/h');
  expect(renderStatus('missing')).toContain('missing: — mm/h');
  expect(renderStatus('undetect')).toContain('undetect: — mm/h');
  expect(renderStatus('invalid')).toContain('invalid: — mm/h');
});

test('coverage, unavailable and other host errors stay visible as separate states', () => {
  const expression = bindings['radar-status']?.props?.text?.value;
  if (!expression) throw new Error('Expected radar status binding.');
  const status = (errorCode: string): unknown =>
    resolveRuntimeBindingExpressionSync(expression, {
      context: createRuntimeEventOperationBindingContext(undefined, {
        capability: 'api.urban-water-monitor.projects.uwm.radar.retrieve',
        errorCode,
        errorMessage: 'The operation failed.',
        loading: false,
        nodeId: 'radar-retrieve',
        status: 'error',
      }),
    });
  expect(status('location_outside_radar_coverage')).toBe(
    'This location is outside radar coverage.',
  );
  expect(status('radar_unavailable')).toBe('The radar service is unavailable.');
  expect(status('unexpected')).toBe('Radar request failed. No reading or write is assumed.');
});

test('recorded radar precipitation can screen rainfall without implying overflow', () => {
  const rule = {
    above: 1,
    basis: 'Recorded radar precipitation rate',
    kind: 'rainfall' as const,
    maximumGapMinutes: 10,
    parameter: 'precipitation_rate',
    unit: 'mm/h',
  };
  const observation = {
    evidence_class: 'measured' as const,
    id: 'radar-cell',
    location_id: '11111111-1111-1111-1111-111111111111',
    measured_at: '2026-12-28T11:00:00Z',
    parameter: 'precipitation_rate',
    source_dataset_id: '22222222-2222-2222-2222-222222222222',
    unit: 'mm/h',
    value: 2.5,
    value_state: 'quantified' as const,
  };
  expect(uwmEventRules.createCandidates([observation], [rule])).toMatchObject([
    { kind: 'rainfall', source_dataset_id: observation.source_dataset_id },
  ]);
  expect(uwmEventRules.createCandidates([{ ...observation, value: 0 }], [rule])).toEqual([]);
  expect(uwmEventRules.createCandidates([observation], [{ ...rule, kind: 'overflow' }])).toEqual(
    [],
  );
});
