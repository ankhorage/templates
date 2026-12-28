import { expect, test } from 'bun:test';

import { isAppManifest } from '@ankhorage/contracts';
import type { BindingValue, StateValue, UiNode } from '@ankhorage/contracts';
import {
  composeRuntimeCapabilityExecutor,
  createRuntimeMemoryStateAdapter,
  dispatchRuntimeComponentEvent,
} from '@ankhorage/runtime';

import { resolveTemplate } from '../src/index.js';
import createDataExchangeFeature from '../src/templates/categories/business-productivity/urban-water-monitor/createDataExchangeFeature.js';
import createUrbanWaterMonitorDatabase from '../src/templates/categories/business-productivity/urban-water-monitor/createUrbanWaterMonitorDatabase.js';

import { isBindingInvocationEvent } from './fixtures/isBindingInvocation.js';

const feature = createDataExchangeFeature();
const { api, dataSources } = createUrbanWaterMonitorDatabase();
const [dataSource] = Object.values(dataSources);
const bindings = Object.values(feature.dataBindings);

/** Flatten one node tree including repeat templates. */
function flatten(node: UiNode): readonly UiNode[] {
  return [
    node,
    ...(node.repeat?.empty ?? []).flatMap(flatten),
    ...(node.children ?? []).flatMap(flatten),
  ];
}

const nodes = Object.values(feature.screens).flatMap(({ root }) => flatten(root));

/** Read the column ids of one table. */
function columnsOf(id: string): readonly unknown[] {
  const columns = nodes.find((node) => node.id === id)?.props?.columns;
  return Array.isArray(columns)
    ? (columns as readonly { readonly id: string }[]).map((column) => column.id)
    : [];
}

test('data exchange composes into a valid manifest without id or route collisions', () => {
  const app = resolveTemplate('business_productivity', 'urban-water-monitor').createAppManifest();
  const composed = {
    ...app,
    apis: { [api.id]: api },
    dataSources,
    navigator: { ...app.navigator, routes: [...app.navigator.routes, ...feature.routes] },
    screens: { ...app.screens, ...feature.screens },
    dataBindings: { ...app.dataBindings, ...feature.dataBindings },
  };

  expect(isAppManifest(composed)).toBe(true);
  expect(new Set(nodes.map(({ id }) => id)).size).toBe(nodes.length);
  for (const id of Object.keys(feature.screens)) expect(Object.keys(app.screens)).not.toContain(id);
  for (const { componentId } of bindings) {
    expect(nodes.map(({ id }) => id)).toContain(componentId);
    expect(Object.keys(app.dataBindings ?? {})).not.toContain(componentId);
  }
});

test('every data capability targets the one database API or a published host operation', () => {
  const used = [
    ...Object.values(feature.screens).flatMap(({ dataLoaders }) => dataLoaders ?? []),
    ...bindings.flatMap(({ events }) =>
      Object.values(events ?? {}).flatMap((list) =>
        list.filter(isBindingInvocationEvent).map(({ target }) => target),
      ),
    ),
  ]
    .map(({ capability }) => capability)
    .filter((capability) => capability.startsWith('api.'));

  const declared = Object.values(api.endpoints).flatMap(({ operations }) =>
    Object.keys(operations).map((operationId) => `api.${api.id}.${operationId}`),
  );

  expect([...new Set(used.filter((capability) => !declared.includes(capability)))].sort()).toEqual([
    'api.urban-water-monitor.projects.uwm.files.download',
    'api.urban-water-monitor.projects.uwm.files.upload',
    'api.urban-water-monitor.projects.uwm.science.export',
  ]);
});

test('value and file tables keep every reported field, including uncertainty and license', () => {
  const tables = {
    'data-bioassays-table': 'uwm_bioassay_results',
    'data-files-table': 'uwm_dataset_versions',
    'data-lab-results-table': 'uwm_lab_results',
    'data-observations-table': 'uwm_environmental_observations',
    'data-samples-table': 'uwm_samples',
  };
  const collections = new Map(Object.entries(dataSource?.collections ?? {}));

  for (const [table, collection] of Object.entries(tables)) {
    const scalar = collections.get(collection)?.fields.filter(({ type }) => type !== 'json') ?? [];
    expect(columnsOf(table)).toEqual(scalar.map(({ name }) => name));
  }
  for (const field of ['value_state', 'qualifier', 'uncertainty', 'quality_status']) {
    expect(columnsOf('data-observations-table')).toContain(field);
  }
});

test('ids, receipt times and audit actors of new exchange records come from the server', () => {
  const collections = new Map(Object.entries(dataSource?.collections ?? {}));
  const generated = (name: string) =>
    collections
      .get(name)
      ?.fields.flatMap(({ name: field, generatedOnInsert }) =>
        generatedOnInsert === undefined ? [] : [`${field}:${generatedOnInsert}`],
      );

  expect(generated('uwm_dataset_versions')).toEqual(['id:uuid', 'ingested_at:utc-receipt-time']);
  expect(generated('uwm_dataset_shares')).toEqual(['id:uuid', 'shared_at:utc-receipt-time']);
  expect(generated('uwm_published_datasets')).toEqual(['id:uuid', 'published_at:utc-receipt-time']);
});

test('an upload becomes a version that keeps the dataset origin and license', async () => {
  const app = createHarness({
    'projects.uwm.files.upload': {
      data: { checksum: 'sha256:abc', media_type: 'text/csv', uri: 'uwm-file://scope/abc.csv' },
    },
    'dataset_version.create': { data: [{ id: 'version-1' }] },
  });
  app.set('source', {
    id: 'source-1',
    provider: 'BAFU',
    license: 'CC BY 4.0',
    url: 'https://example.invalid/data',
    retrieved_at: '2026-01-02T00:00:00Z',
  });
  const picked = { fileName: 'river.csv', kind: 'local', uri: 'blob:picked' };

  await app.fireAsync('data-version-file', 'uploader.valueChange', { value: picked });
  app.set('version', '2026-01');
  await app.fireAsync('data-version-create', 'button.press');

  expect(app.calls.map(({ operationId }) => operationId)).toEqual([
    'projects.uwm.files.upload',
    'dataset_version.create',
    'dataset_version.list',
  ]);
  expect(app.calls[0]?.input).toEqual({ body: picked });
  expect(app.calls[1]?.input).toEqual({
    body: {
      checksum: 'sha256:abc',
      file_name: 'sha256:abc',
      license: 'CC BY 4.0',
      media_type: 'text/csv',
      provider: 'BAFU',
      representation: 'raw',
      retrieved_at: '2026-01-02T00:00:00Z',
      source_dataset_id: 'source-1',
      source_url: 'https://example.invalid/data',
      uri: 'uwm-file://scope/abc.csv',
      version: '2026-01',
    },
  });
});

test('a rejected upload or a source without license creates no version', async () => {
  const app = createHarness({ 'dataset_version.create': { data: [] } });
  app.set('source', { id: 'source-1', provider: 'BAFU', retrieved_at: '2026-01-02T00:00:00Z' });
  app.set('version', '1');

  await app.fireAsync('data-version-file', 'uploader.valueChange', {
    value: { kind: 'local', uri: 'blob:picked' },
  });
  await app.fireAsync('data-version-create', 'button.press');

  expect(app.calls.map(({ operationId }) => operationId)).toEqual([
    'projects.uwm.files.upload',
    'dataset_version.list',
  ]);
});

test('sharing and publishing copy the chosen version and leave server fields out', async () => {
  const version = {
    checksum: 'sha256:abc',
    file_name: 'river.csv',
    id: 'version-1',
    ingested_at: '2026-01-02T00:00:00Z',
    license: 'CC BY 4.0',
    provider: 'BAFU',
    recorded_by: 'someone',
    representation: 'normalized',
    uri: 'uwm-file://scope/abc.csv',
    version: '2026-01',
  };
  const app = createHarness({
    'dataset_share.create': { data: [{ id: 'share-1' }] },
    'published_dataset.create': { data: [{ id: 'publication-1' }] },
  });

  await app.fireAsync('data-share-create', 'button.press');
  expect(app.calls.map(({ operationId }) => operationId)).toEqual(['dataset_share.list']);

  app.set('shared', version);
  app.set('project', 'project-a');
  app.set('title', 'River water 2026');
  await app.fireAsync('data-share-create', 'button.press');
  await app.fireAsync('data-publish-create', 'button.press');

  const sent = (operationId: string) =>
    app.calls.find((call) => call.operationId === operationId)?.input;
  expect(sent('dataset_share.create')).toEqual({
    body: {
      audience_role: 'research_team',
      dataset_version_id: 'version-1',
      project_ref: 'project-a',
    },
  });
  expect(sent('published_dataset.create')).toEqual({
    body: {
      checksum: 'sha256:abc',
      dataset_version_id: 'version-1',
      file_name: 'river.csv',
      license: 'CC BY 4.0',
      provider: 'BAFU',
      representation: 'normalized',
      title: 'River water 2026',
      uri: 'uwm-file://scope/abc.csv',
      version: '2026-01',
    },
  });
});

test('exports and downloads bind the host operation result and returned filename to the ZORA link', async () => {
  const app = createHarness({
    'projects.uwm.files.download': { fileName: 'river.csv', url: 'blob:download' },
    'projects.uwm.science.export': { fileName: 'uwm-export.csv', url: 'blob:export' },
  });

  await app.fireAsync('data-export-prepare', 'button.press');
  await app.fireAsync(
    'data-downloads-prepare',
    'button.press',
    {},
    {
      'data-downloads-item': { uri: 'uwm-file://scope/abc.csv', file_name: 'river.csv' },
    },
  );

  expect(app.calls.map(({ operationId, input }) => ({ operationId, input }))).toEqual([
    {
      operationId: 'projects.uwm.science.export',
      input: { format: 'csv', representation: 'raw', resource: 'environmental_observation' },
    },
    { operationId: 'projects.uwm.files.download', input: { uri: 'uwm-file://scope/abc.csv' } },
  ]);
  expect(feature.dataBindings['data-download-link']?.props?.href?.value).toMatchObject({
    value: { path: 'url', result: 'dataExchange.download' },
    fallback: { value: '' },
  });
  expect(feature.dataBindings['data-download-link']?.props?.downloadFilename?.value).toMatchObject({
    path: 'fileName',
    result: 'dataExchange.download',
  });
  expect(feature.dataBindings['data-export-link']?.props?.downloadFilename?.value).toMatchObject({
    path: 'fileName',
    result: 'dataExchange.export',
  });
});

test('only shares and publications can be removed', () => {
  const removals = bindings.flatMap(({ events }) =>
    Object.values(events ?? {}).flatMap((list) =>
      list
        .filter(isBindingInvocationEvent)
        .map(({ target }) => target.capability)
        .filter((id) => id.startsWith('api.') && id.endsWith('.delete')),
    ),
  );

  expect(removals).toEqual([
    'api.urban-water-monitor.dataset_share.delete',
    'api.urban-water-monitor.published_dataset.delete',
  ]);
});

/** Drive the authored bindings through the released Runtime with a recording transport. */
function createHarness(responses: Readonly<Record<string, BindingValue>>) {
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const calls: { readonly input: unknown; readonly operationId: string }[] = [];
  const executeCapability = composeRuntimeCapabilityExecutor({
    stateAdapter,
    apiCapabilityExecutor: ({ capability, input }) => {
      // The runtime also asks here for an unset draft or an absent record field.
      if (!capability.startsWith('api.')) {
        return Promise.resolve({ ok: false, diagnostics: [] });
      }
      const operationId = capability.slice(`api.${api.id}.`.length);
      calls.push({ operationId, input });
      const data = new Map(Object.entries(responses)).get(operationId);
      return Promise.resolve(
        data === undefined && !operationId.endsWith('.list')
          ? { ok: false, diagnostics: [] }
          : { ok: true, data: data ?? { data: [] }, diagnostics: [] },
      );
    },
  });

  return {
    calls,
    set: (path: string, value: StateValue) => {
      stateAdapter.set(`urbanWater.dataExchange.${path}`, value);
    },
    fireAsync: async (
      componentId: string,
      type: string,
      payload: Readonly<Record<string, unknown>> = {},
      context: Record<string, unknown> = {},
    ) => {
      await dispatchRuntimeComponentEvent({
        node: { id: componentId, type: 'View' },
        event: { type, payload, sourceNodeId: componentId },
        eventName: type.split('.').at(-1) ?? type,
        context,
        dataBindings: feature.dataBindings,
        executeCapability,
        stateAdapter,
      });
    },
  };
}
