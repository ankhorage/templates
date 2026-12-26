import { expect, test } from 'bun:test';

import { isAppManifest } from '@ankhorage/contracts';
import type { UiNode } from '@ankhorage/contracts';

import { resolveTemplate } from '../src/index.js';
import createDataExchangeFeature from '../src/templates/categories/business-productivity/urban-water-monitor/createDataExchangeFeature.js';
import createUrbanWaterMonitorDatabase from '../src/templates/categories/business-productivity/urban-water-monitor/createUrbanWaterMonitorDatabase.js';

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

test('every data capability targets a declared operation', () => {
  const declared = Object.values(api.endpoints).flatMap((endpoint) =>
    Object.keys(endpoint.operations).map((id) => `api.${api.id}.${id}`),
  );
  const used = [
    ...Object.values(feature.screens).flatMap(({ dataLoaders }) => dataLoaders ?? []),
    ...bindings.flatMap(({ events }) =>
      Object.values(events ?? {}).flatMap((list) => list.map(({ target }) => target)),
    ),
  ]
    .map(({ capability }) => capability)
    .filter((capability) => capability.startsWith('api.'));

  expect(used.length).toBeGreaterThan(0);
  for (const capability of used) expect(declared).toContain(capability);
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

test('downloads serve the registered file and only shares and publications can be removed', () => {
  expect(nodes.find((node) => node.id === 'data-download-link')?.props?.download).toBe(true);
  expect(feature.dataBindings['data-download-link']?.props?.href?.value).toEqual({
    capability: 'context.datasetFile',
    path: 'uri',
  });
  const removals = bindings.flatMap(({ events }) =>
    Object.values(events ?? {}).flatMap((list) =>
      list.map(({ target }) => target.capability).filter((id) => id.endsWith('.delete')),
    ),
  );
  expect(removals).toEqual([
    'api.urban-water-monitor.dataset_share.delete',
    'api.urban-water-monitor.published_dataset.delete',
  ]);
  expect(nodes.find((node) => node.id === 'data-share-create')?.props?.disabled).toBe(true);
  expect(feature.dataBindings['data-share-create']).toBeUndefined();
});
