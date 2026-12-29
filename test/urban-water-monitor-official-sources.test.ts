import { expect, test } from 'bun:test';

import type { BindingValue, UiNode } from '@ankhorage/contracts';
import {
  composeRuntimeCapabilityExecutor,
  createRuntimeEventOperationBindingContext,
  createRuntimeEventOperationLifecycle,
  createRuntimeMemoryStateAdapter,
  dispatchRuntimeComponentEvent,
  IDLE_RUNTIME_EVENT_OPERATION_STATE,
  resolveRuntimeBindingValueSync,
  type RuntimeEventOperationState,
} from '@ankhorage/runtime';

import { resolveTemplate, validateTemplateManifest } from '../src/index.js';
import {
  NAWA_RECORD,
  OFFICIAL_SOURCE_OPERATIONS,
  SOURCE_RECORD,
  SOURCE_RETRIEVE,
} from '../src/templates/categories/business-productivity/urban-water-monitor/features/official-sources/constants/operations.js';
import { createOfficialSourcesFeature } from '../src/templates/categories/business-productivity/urban-water-monitor/features/official-sources/createOfficialSourcesFeature.js';

const { dataBindings } = createOfficialSourcesFeature();
const nawa = 'official-bafu-nawa-trend-measurements-list';
const retrieved = { data: { status: 'retrieved', results: [] } };

function createHost(
  calls: { capability: string; input: unknown }[],
  replies: Map<string, BindingValue | string>,
) {
  return ({ capability, input }: { capability: string; input?: unknown }) => {
    calls.push({ capability, input });
    const reply = replies.get(capability);
    return Promise.resolve(
      typeof reply === 'string'
        ? {
            ok: false as const,
            diagnostics: [
              { code: reply, message: 'Host rejected request', severity: 'error' as const },
            ],
          }
        : { ok: true as const, diagnostics: [], data: reply ?? null },
    );
  };
}

function sourceBinding(id: string, prop: string) {
  const props = new Map(Object.entries(dataBindings)).get(id)?.props ?? {};
  const binding = new Map(Object.entries(props)).get(prop);
  if (!binding) throw new Error(`Missing ${id}.${prop}`);
  return binding;
}

function session() {
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const calls: { capability: string; input: unknown }[] = [];
  const slots = new Map<string, BindingValue | undefined>();
  const replies = new Map<string, BindingValue | string>([
    [SOURCE_RETRIEVE, retrieved],
    [NAWA_RECORD, { data: { recorded: 0, status: 'missing' } }],
  ]);
  let operation: RuntimeEventOperationState = IDLE_RUNTIME_EVENT_OPERATION_STATE;
  const eventOperationLifecycle = createRuntimeEventOperationLifecycle((next) => {
    operation = next;
  });
  const executeCapability = composeRuntimeCapabilityExecutor({
    stateAdapter,
    apiCapabilityExecutor: createHost(calls, replies),
  });
  return {
    calls,
    replies,
    set: (path: string, value: BindingValue) => stateAdapter.set(`urbanWater.${path}`, value),
    async emit(
      id: string,
      eventName = 'press',
      type: UiNode['type'] = 'Button',
      payload: object = {},
    ) {
      await dispatchRuntimeComponentEvent({
        dataBindings,
        event: { payload, sourceNodeId: id, type: `${type.toLowerCase()}.${eventName}` },
        eventName,
        eventOperationLifecycle,
        executeCapability,
        node: { id, type },
        resultSlots: Object.fromEntries(slots),
        stateAdapter,
        writeResultSlot: (key, value) => {
          slots.set(key, value);
        },
      });
    },
    read(id: string, prop: string, context: Record<string, BindingValue> = {}) {
      const binding = sourceBinding(id, prop);
      return resolveRuntimeBindingValueSync(binding, {
        context: { ...createRuntimeEventOperationBindingContext(undefined, operation), ...context },
        resultSlots: Object.fromEntries(slots),
        stateAdapter,
      });
    },
  };
}

test('the portable manifest adds host requirements and reachable source screens without new transport', () => {
  const manifest = resolveTemplate(
    'business_productivity',
    'urban-water-monitor',
  ).createAppManifest();
  expect(validateTemplateManifest(manifest, 'release')).toMatchObject({
    status: 'ready',
    diagnostics: [],
  });
  expect(manifest.requires?.capabilities).toContainEqual({
    capability: 'projects.uwm.sources.retrieve',
    provider: { packageName: '@ankhorage/projects' },
  });
  expect(manifest.requires?.capabilities).toContainEqual({
    capability: 'projects.uwm.sources.record',
    provider: { packageName: '@ankhorage/projects' },
  });
  expect(manifest.requires?.capabilities).toContainEqual({
    capability: 'projects.uwm.nawa-trend.record',
    provider: { packageName: '@ankhorage/projects' },
  });
  expect(new Set(OFFICIAL_SOURCE_OPERATIONS.map(({ source }) => source)).size).toBe(8);
  expect(JSON.stringify(createOfficialSourcesFeature())).not.toMatch(
    /https?:|credential|api\.bafu/,
  );
});

test('only supported measured-source screens expose the authorized record action', () => {
  const supported =
    'official-bafu-hydrology-live official-bafu-hydrology-data_10min_mean official-meteoswiss-stac-smn-readings official-datalakes-file-get-recent-json'.split(
      ' ',
    );
  const feature = createOfficialSourcesFeature();
  for (const id of supported) expect(feature.dataBindings[`${id}-record`]).toBeDefined();
  for (const operation of OFFICIAL_SOURCE_OPERATIONS) {
    const id = `official-${operation.source}-${operation.operation.replaceAll('.', '-')}`;
    if (supported.includes(id) || id === nawa) continue;
    expect(feature.dataBindings[`${id}-record`]).toBeUndefined();
  }
});

test('source recording requires confirmation and sends the reviewed selection, not edited inputs', async () => {
  const current = session();
  const id = 'official-meteoswiss-stac-smn-readings';
  current.set(`${id}.draft.stationId`, 'abo');
  current.set(`${id}.draft.assetId`, 'ogd-smn_abo.csv');
  current.set(`${id}.draft.from`, '2026-12-01T00:00:00Z');
  current.set(`${id}.draft.to`, '2026-12-02T00:00:00Z');
  await current.emit(`${id}-record`);
  expect(current.calls).toHaveLength(0);
  await current.emit(`${id}-retrieve`);
  expect(current.read(`${id}-record`, 'disabled')).toBe(true);
  await current.emit(`${id}-confirm`, 'checkedChange', 'Switch', { checked: true });
  current.set(`${id}.draft.stationId`, 'unreviewed');
  expect(current.read(`${id}-record`, 'disabled')).toBe(false);
  await current.emit(`${id}-record`);
  expect(current.calls[1]).toEqual({ capability: SOURCE_RECORD, input: current.calls[0]?.input });
  expect(current.read(`${id}-record-summary`, 'text')).toContain('unconfirmed');
  current.replies.set(SOURCE_RECORD, 'metadata_import_incomplete');
  await current.emit(`${id}-record`);
  expect(current.read(`${id}-record-status`, 'text')).toContain('partial writes may exist');
  current.replies.set(SOURCE_RECORD, { data: { status: 'recorded', recorded: 2, outcomes: [] } });
  await current.emit(`${id}-record`);
  expect(current.read(`${id}-record-summary`, 'text')).toBe(
    'Last confirmed host response status: recorded; recorded: 2',
  );
});

test('Datalakes recording stays disabled for model and ambiguous projections', async () => {
  const current = session();
  const id = 'official-datalakes-file-get-recent-json';
  current.set(`${id}.draft.dataset_id`, '42');
  for (const data of [
    { dataset: { dataKind: 'model' }, projection: { status: 'complete' } },
    { dataset: { dataKind: 'observation' }, projection: { status: 'ambiguous' } },
  ]) {
    current.replies.set(SOURCE_RETRIEVE, {
      data: { status: 'retrieved', results: [{ kind: 'dataset-series', data }] },
    });
    await current.emit(`${id}-retrieve`);
    await current.emit(`${id}-confirm`, 'checkedChange', 'Switch', { checked: true });
    expect(current.read(`${id}-record`, 'disabled')).toBe(true);
    await current.emit(`${id}-record`);
  }
  expect(current.calls.every(({ capability }) => capability === SOURCE_RETRIEVE)).toBe(true);
});

test('every supported operation sends its exact source, operation and bounded parameter shape', async () => {
  for (const operation of OFFICIAL_SOURCE_OPERATIONS) {
    const current = session();
    const id = `official-${operation.source}-${operation.operation.replaceAll('.', '-')}`;
    for (const field of operation.fields) {
      if (!['COUNT', 'limit', 'rows', 'start', 'STARTINDEX'].includes(field))
        current.set(`${id}.draft.${field}`, field === 'dataset_id' ? '42' : `chosen-${field}`);
    }
    await current.emit(`${id}-retrieve`);
    expect(current.calls).toEqual([
      {
        capability: SOURCE_RETRIEVE,
        input: {
          body: {
            source: operation.source,
            operation: operation.operation,
            values: {
              ...operation.fixed,
              ...Object.fromEntries(
                operation.fields.map((field) => [
                  field,
                  field === 'dataset_id'
                    ? 42
                    : ['COUNT', 'limit', 'rows'].includes(field)
                      ? 10
                      : ['start', 'STARTINDEX'].includes(field)
                        ? 0
                        : `chosen-${field}`,
                ]),
              ),
            },
          },
        },
      },
    ]);
  }
});

test('recording requires retrieval and explicit consent and uses the reviewed snapshot after draft edits', async () => {
  const current = session();
  current.set(`${nawa}.confirmed`, true);
  await current.emit(`${nawa}-record`);
  expect(current.calls).toHaveLength(0);
  current.set(`${nawa}.draft.stationId`, 'NAWA-1');
  current.set(`${nawa}.draft.from`, '2026-12-01T00:00:00Z');
  current.set(`${nawa}.draft.to`, '2026-12-02T00:00:00Z');
  await current.emit(`${nawa}-retrieve`);
  expect(current.read(`${nawa}-record`, 'disabled')).toBe(true);
  await current.emit(`${nawa}-record`);
  expect(current.calls).toHaveLength(1);
  await current.emit(`${nawa}-confirm`, 'checkedChange', 'Switch', { checked: true });
  current.set(`${nawa}.draft.stationId`, 'NOT-REVIEWED');
  expect(current.read(`${nawa}-record`, 'disabled')).toBe(false);
  await current.emit(`${nawa}-record`);
  expect(current.calls[1]).toEqual({ capability: NAWA_RECORD, input: current.calls[0]?.input });
  expect(current.read(`${nawa}-record-empty`, 'text')).toBe('No NAWA rows found. Recorded: 0.');
});

test('a failed follow-up retrieval invalidates confirmation and cannot record a stale response', async () => {
  const current = session();
  await current.emit(`${nawa}-retrieve`);
  current.set(`${nawa}.confirmed`, true);
  current.replies.set(SOURCE_RETRIEVE, 'source_retrieval_incomplete');
  await current.emit(`${nawa}-retrieve`);
  current.set(`${nawa}.confirmed`, true);
  expect(current.read(`${nawa}-record`, 'disabled')).toBe(true);
  await current.emit(`${nawa}-record`);
  expect(current.calls.every(({ capability }) => capability === SOURCE_RETRIEVE)).toBe(true);
});

test('partial recording and unavailable provider responses never claim success', async () => {
  const current = session();
  current.replies.set(SOURCE_RETRIEVE, 'source_freshness_unconfigured');
  await current.emit(`${nawa}-retrieve`);
  expect(current.read(`${nawa}-status`, 'text')).toContain('Retrieval failed or incomplete');
  current.replies.set(SOURCE_RETRIEVE, retrieved);
  await current.emit(`${nawa}-retrieve`);
  current.set(`${nawa}.confirmed`, true);
  current.replies.set(NAWA_RECORD, 'metadata_import_incomplete');
  await current.emit(`${nawa}-record`);
  expect(current.read(`${nawa}-record-status`, 'text')).toContain('partial writes may exist');
  expect(current.read(`${nawa}-record-status`, 'text')).not.toContain('Request completed');
});

test('result fields preserve zero, censored raw values, missing values, evidence kinds and partial status', () => {
  const current = session();
  expect(
    current.read(`${nawa}-row-3`, 'text', { sourceRow: { wire: { measuredValue: '<0.010' } } }),
  ).toBe('wire.measuredValue: <0.010');
  expect(current.read(`${nawa}-row-5`, 'text', { sourceRow: { value: { value: 0 } } })).toBe(
    'value.value: 0',
  );
  expect(
    current.read(`${nawa}-row-5`, 'text', { sourceRow: { value: { status: 'missing' } } }),
  ).toContain('Not supplied');
  expect(current.read(`${nawa}-group-0`, 'text', { sourceGroup: { kind: 'modelled-value' } })).toBe(
    'kind: modelled-value',
  );
  expect(current.read(`${nawa}-group-1`, 'text', { sourceGroup: { status: 'partial' } })).toBe(
    'status: partial',
  );
});

test('nested Datalakes values and GeoJSON coordinates keep dimensions and missing states', () => {
  const current = session();
  const series = 'official-datalakes-file-get-recent-json-series-level-1';
  expect(
    current.read(`${series}-value-1`, 'text', { sourceValue1: { status: 'available', value: 0 } }),
  ).toBe('value: 0');
  expect(current.read(`${series}-value-0`, 'text', { sourceValue1: { status: 'missing' } })).toBe(
    'status: missing',
  );
  expect(current.read(`${series}-array`, 'when', { sourceValue1: [{ status: 'missing' }] })).toBe(
    true,
  );
  expect(current.read(`${series}-scalar`, 'when', { sourceValue1: [{ status: 'missing' }] })).toBe(
    false,
  );
  expect(
    current.read('official-geo-admin-rest-feature-get-geometry-level-2-coordinate', 'text', {
      sourceValue2: 8.55,
    }),
  ).toBe('8.55');
});
