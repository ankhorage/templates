import { expect, test } from 'bun:test';

import {
  isAppManifest,
  type SerializableValue,
  type StateAdapter,
  type UiNode,
} from '@ankhorage/contracts';
import {
  composeRuntimeCapabilityExecutor,
  createRuntimeEventOperationLifecycle,
  createRuntimeMemoryStateAdapter,
  dispatchRuntimeComponentEvent,
  resolveRuntimeBindingExpressionSync,
  type RuntimeEventOperationState,
} from '@ankhorage/runtime';

import { resolveTemplate } from '../src/index.js';
import createUrbanWaterMonitorDatabase from '../src/templates/categories/business-productivity/urban-water-monitor/createUrbanWaterMonitorDatabase.js';
import createScientificSamplingFeature from '../src/templates/categories/business-productivity/urban-water-monitor/features/scientific-sampling/createScientificSamplingFeature.js';

const feature = createScientificSamplingFeature();
const { api, dataSources } = createUrbanWaterMonitorDatabase();
const operations = new Map(
  Object.values(api.endpoints).flatMap(({ operations: own }) => Object.entries(own)),
);
const collections = Object.values(dataSources).flatMap((source) =>
  Object.values(source.collections ?? {}),
);

/** Fields no released binding can generate; the service has to assign them. */
const HOST_ASSIGNED = ['id', 'ingested_at'];

/** Flatten the node tree of every feature screen. */
function collectNodes(node: UiNode): readonly UiNode[] {
  return [node, ...(node.children ?? []).flatMap(collectNodes)];
}

/** Every capability invocation authored by the feature. */
function collectInvocations() {
  return [
    ...Object.values(feature.dataBindings).flatMap((binding) =>
      Object.values(binding.events ?? {})
        .flat()
        .map(({ target }) => target),
    ),
    ...Object.values(feature.screens).flatMap(({ dataLoaders }) => dataLoaders ?? []),
  ];
}

/** Dispatch one authored event against a fake service and record what it receives. */
async function dispatch(args: {
  readonly nodeId: string;
  readonly accept?: boolean;
  readonly forms?: Record<string, SerializableValue>;
  readonly payload?: object;
  readonly selected?: Record<string, SerializableValue>;
  readonly type?: string;
}) {
  const stateAdapter: StateAdapter = createRuntimeMemoryStateAdapter({
    initialState: { uwmSampling: { forms: args.forms ?? {}, selected: args.selected ?? {} } },
  });
  const calls: { readonly capability: string; readonly input: unknown }[] = [];
  const statuses: RuntimeEventOperationState[] = [];
  const event = {
    type: args.type ?? 'button.press',
    sourceNodeId: args.nodeId,
    payload: args.payload ?? {},
  };
  await dispatchRuntimeComponentEvent({
    node: { id: args.nodeId, type: 'Button' },
    event,
    dataBindings: feature.dataBindings,
    stateAdapter,
    eventOperationLifecycle: createRuntimeEventOperationLifecycle((state) => statuses.push(state)),
    executeCapability: composeRuntimeCapabilityExecutor({
      stateAdapter,
      apiCapabilityExecutor: ({ capability, input }) => {
        calls.push({ capability, input });
        return Promise.resolve(
          args.accept === false
            ? { ok: false, diagnostics: [] }
            : { ok: true, data: { data: [] }, diagnostics: [] },
        );
      },
    }),
  });
  const read = (path: string) => {
    const result = stateAdapter.get(path);
    return result.ok ? result.data : undefined;
  };
  return { calls, statuses, read };
}

/** Read the status line of one submit button for an operation state. */
function statusText(formId: string, state: RuntimeEventOperationState | undefined) {
  const id = `uwm-${formId}-submit-status`;
  const expression = new Map(Object.entries(feature.dataBindings)).get(id)?.props?.text?.value;
  if (expression === undefined) return undefined;
  return resolveRuntimeBindingExpressionSync(expression, {
    context: { runtime: { eventOperation: state } },
  });
}

test('scientific screens compose into the manifest without changing community routes', () => {
  const manifest = resolveTemplate(
    'business_productivity',
    'urban-water-monitor',
  ).createAppManifest();
  const composed = {
    ...manifest,
    apis: { [api.id]: api },
    dataSources,
    screens: { ...manifest.screens, ...feature.screens },
    dataBindings: { ...manifest.dataBindings, ...feature.dataBindings },
  };

  expect(isAppManifest(composed)).toBe(true);
  expect(JSON.parse(JSON.stringify(feature))).toEqual(feature);
  expect(Object.keys(feature.screens).filter((id) => id in manifest.screens)).toEqual([]);
  expect(
    Object.keys(feature.dataBindings).filter((id) => id in (manifest.dataBindings ?? {})),
  ).toEqual([]);
  expect(feature.routes.map(({ screenId }) => screenId)).toEqual(Object.keys(feature.screens));

  const ids = Object.values(feature.screens).flatMap(({ root }) =>
    collectNodes(root).map(({ id }) => id),
  );
  expect(new Set(ids).size).toBe(ids.length);
  expect(Object.keys(feature.dataBindings).filter((id) => !ids.includes(id))).toEqual([]);
});

test('every API invocation targets a declared operation', () => {
  const prefix = `api.${api.id}.`;
  const invoked = collectInvocations()
    .map(({ capability }) => capability)
    .filter((capability) => capability.startsWith('api.'));

  expect(invoked.every((capability) => capability.startsWith(prefix))).toBe(true);
  expect(invoked.filter((capability) => !operations.has(capability.slice(prefix.length)))).toEqual(
    [],
  );
});

test('create requests carry every required field except the two the service must assign', () => {
  const writes = collectInvocations().filter(({ capability }) => capability.endsWith('.create'));

  expect(writes).toHaveLength(9);
  for (const { capability, input } of writes) {
    const operationId = capability.slice(`api.${api.id}.`.length);
    const name = operations.get(operationId)?.database?.collection;
    const fields = collections.find((collection) => collection.name === name)?.fields ?? [];
    const body = new Map(Object.entries(input ?? {})).get('body');
    const sent = body !== undefined && 'fields' in body ? Object.keys(body.fields) : [];

    expect(sent.filter((key) => !fields.some((field) => field.name === key))).toEqual([]);
    const missing = fields
      .filter((field) => field.required === true && field.defaultValue === undefined)
      .map((field) => field.name)
      .filter((field) => !sent.includes(field));
    expect(missing.filter((field) => !HOST_ASSIGNED.includes(field))).toEqual([]);
  }
});

test('a deployment submits its entries with calibration and leaves cleared inputs out', async () => {
  const { calls, statuses, read } = await dispatch({
    nodeId: 'uwm-deployment-submit',
    forms: {
      deployment: {
        sampler_code: 'PS-7',
        deployed_at: '2027-03-02T09:00+01:00',
        task_id: '',
        calibration: { reference: 'Sampling rate study 12' },
      },
    },
  });

  expect(calls[0]).toEqual({
    capability: 'api.urban-water-monitor.deployment.create',
    input: {
      body: {
        sampler_code: 'PS-7',
        deployed_at: '2027-03-02T09:00+01:00',
        calibration: { reference: 'Sampling rate study 12' },
      },
    },
  });
  expect(calls.map(({ capability }) => capability)).toContain(
    'api.urban-water-monitor.deployment.list',
  );
  expect(statuses.map(({ status }) => status)).toContain('loading');
  expect(statusText('deployment', statuses.at(-1))).toBe('Saved by the service.');
  expect(read('uwmSampling.forms.deployment')).toBeUndefined();
});

test('a rejected submission stays an error and keeps the entries', async () => {
  const { calls, statuses, read } = await dispatch({
    nodeId: 'uwm-sample-submit',
    accept: false,
    forms: { sample: { qr_code: 'QR-1' } },
  });

  expect(calls).toHaveLength(1);
  expect(statuses.at(-1)?.status).toBe('error');
  expect(statusText('sample', statuses.at(-1))).toStartWith('Not saved.');
  expect(statusText('custody', statuses.at(-1))).toBe('');
  expect(read('uwmSampling.forms.sample.qr_code')).toBe('QR-1');
});

test('only a quantified sensor reading carries a number', async () => {
  const bodyFor = async (value_state: string, raw_value: string) => {
    const { calls } = await dispatch({
      nodeId: 'uwm-sensor-submit',
      forms: { sensor: { value_state, raw_value } },
    });
    return (calls[0]?.input as { body: Record<string, unknown> }).body;
  };

  expect(await bodyFor('quantified', '0')).toMatchObject({
    value: 0,
    raw_value: '0',
    method: 'continuous_sensor',
    evidence_class: 'measured',
  });
  expect(await bodyFor('below_loq', '<0.05')).not.toHaveProperty('value');
});

test('task assignment and custody steps use the selected record', async () => {
  const assignment = await dispatch({
    nodeId: 'uwm-assignment-submit',
    selected: { task: 'task-1' },
    forms: { assignment: { assignee: 'Field team B', status: 'assigned' } },
  });
  const custody = await dispatch({
    nodeId: 'uwm-custody-submit',
    selected: { sample: 'sample-1' },
    forms: { custody: { action: 'handed_over' } },
  });

  expect(assignment.calls[0]?.input).toEqual({
    id: 'task-1',
    body: { assignee: 'Field team B', status: 'assigned' },
  });
  expect(custody.calls[0]?.input).toEqual({
    body: { action: 'handed_over', sample_id: 'sample-1' },
  });
  expect(custody.read('uwmSampling.selected.sample')).toBe('sample-1');
});

test('inputs and selections store the released event value', async () => {
  const note = await dispatch({
    nodeId: 'uwm-note-description',
    type: 'textInput.changeText',
    payload: { value: 'Foam at the outfall' },
  });
  const custody = await dispatch({
    nodeId: 'uwm-custody-sample',
    type: 'select.valueChange',
    payload: { value: 'sample-2' },
  });

  expect(note.read('uwmSampling.forms.note.description')).toBe('Foam at the outfall');
  expect(custody.read('uwmSampling.selected.sample')).toBe('sample-2');
});

test('custody history shows only the chosen sample', () => {
  const rows = feature.dataBindings['uwm-custody-table']?.props?.rows?.value;
  const resolveFor = (sample: string | undefined) => {
    const stateAdapter = createRuntimeMemoryStateAdapter({
      initialState: { uwmSampling: { selected: sample === undefined ? {} : { sample } } },
    });
    return rows === undefined
      ? undefined
      : resolveRuntimeBindingExpressionSync(rows, {
          stateAdapter,
          resultSlots: {
            'uwmSampling.custody_event': { data: [{ sample_id: 'a' }, { sample_id: 'b' }] },
          },
        });
  };

  expect(resolveFor('b')).toEqual([{ sample_id: 'b' }]);
  expect(resolveFor(undefined)).toEqual([]);
});
