import { expect, test } from 'bun:test';

import type { UiNode } from '@ankhorage/contracts';
import type { DataOperationConfig } from '@ankhorage/contracts/data';

import { resolveTemplate, validateTemplateManifest } from '../src/index.js';
import createUrbanWaterMonitorDatabase from '../src/templates/categories/business-productivity/urban-water-monitor/createUrbanWaterMonitorDatabase.js';
import { SUBSTANCE_CATALOG } from '../src/templates/categories/business-productivity/urban-water-monitor/laboratory/constants/substanceCatalog.js';
import createLaboratoryFeature from '../src/templates/categories/business-productivity/urban-water-monitor/laboratory/createLaboratoryFeature.js';

import { ordinaryInvocation } from './fixtures/ordinaryInvocation.js';

const { api, dataSources } = createUrbanWaterMonitorDatabase();
const feature = createLaboratoryFeature();
const actorFields = ['recorded_by', 'reviewed_by'];
const operations: readonly DataOperationConfig[] = Object.values(api.endpoints).flatMap(
  (endpoint) => Object.values(endpoint.operations),
);
const collections = Object.values(dataSources).flatMap(({ collections: declared }) =>
  Object.values(declared ?? {}),
);

/** Collect a node and all of its descendants. */
function nodes(node: UiNode): readonly UiNode[] {
  return [node, ...(node.children ?? []).flatMap(nodes)];
}

const allNodes = Object.values(feature.screens).flatMap(({ root }) => nodes(root));

/** Read the body fields and capability of every submit button. */
const submissions = Object.values(feature.dataBindings).flatMap((binding) =>
  (binding.events?.press ?? []).flatMap(({ target }) => {
    const body = ordinaryInvocation(target)?.input?.body;
    return body !== undefined && 'kind' in body && body.kind === 'object'
      ? [
          {
            id: binding.componentId,
            capability: ordinaryInvocation(target)?.capability ?? '',
            fields: body.fields,
          },
        ]
      : [];
  }),
);

test('the laboratory feature composes into a releasable manifest without changing the template', () => {
  const base = resolveTemplate('business_productivity', 'urban-water-monitor').createAppManifest();
  const manifest = {
    ...base,
    dataSources,
    apis: { [api.id]: api },
    screens: { ...base.screens, ...feature.screens },
    dataBindings: { ...base.dataBindings, ...feature.dataBindings },
    navigator: { ...base.navigator, routes: [...base.navigator.routes, ...feature.routes] },
  };

  expect(validateTemplateManifest(manifest, 'release')).toMatchObject({
    status: 'ready',
    diagnostics: [],
  });
  expect(Object.keys(base.screens).some((id) => id.startsWith('lab-'))).toBe(false);
  expect(new Set(allNodes.map(({ id }) => id)).size).toBe(allNodes.length);
  const nodeIds = new Set(allNodes.map(({ id }) => id));
  for (const id of Object.keys(feature.dataBindings)) expect(nodeIds.has(id)).toBe(true);
});

test('every database submission targets a declared operation and supplies each required field', () => {
  expect(submissions.length).toBeGreaterThan(0);
  for (const { capability, fields } of submissions) {
    if (!capability.endsWith('.create')) continue;
    const operation = operations.find(({ id }) => `api.urban-water-monitor.${id}` === capability);
    const collection = collections.find(({ name }) => name === operation?.database?.collection);
    const declared = collection?.fields.map(({ name }) => name) ?? [];

    expect(operation?.intent).toBe('create');
    for (const name of Object.keys(fields)) expect(declared).toContain(name);
    for (const { name, required, defaultValue, generatedOnInsert } of collection?.fields ?? []) {
      if (generatedOnInsert !== undefined || actorFields.includes(name)) {
        expect(fields).not.toHaveProperty(name);
      } else if (required === true && defaultValue === undefined) {
        expect(fields).toHaveProperty(name);
      }
    }
  }
});

test('laboratory host calls use the published Projects operation contracts', () => {
  const capabilities = Object.values(feature.dataBindings).flatMap((binding) =>
    Object.values(binding.events ?? {})
      .flat()
      .flatMap(({ target }) => ordinaryInvocation(target)?.capability ?? []),
  );
  expect([
    ...new Set(capabilities.filter((capability) => capability.includes('projects.uwm'))),
  ]).toEqual([
    'api.urban-water-monitor.projects.uwm.lab.import',
    'api.urban-water-monitor.projects.uwm.files.upload',
    'api.urban-water-monitor.projects.uwm.files.download',
  ]);
});

test('record ids and receipt times are declared as server-generated', () => {
  for (const { fields } of collections) {
    expect(fields.find(({ name }) => name === 'id')?.generatedOnInsert).toBe('uuid');
    const receipt = fields.find(({ name }) => name === 'ingested_at');
    if (receipt !== undefined) expect(receipt.generatedOnInsert).toBe('utc-receipt-time');
  }
  expect(allNodes.some(({ id }) => /-(?:id|ingested_at|recorded_by|reviewed_by)$/u.test(id))).toBe(
    false,
  );
});

test('blank inputs are omitted instead of becoming zero', () => {
  const result = submissions.find(({ id }) => id === 'lab-result-form-save');

  const numeric = Object.entries(result?.fields ?? {}).filter(([name]) =>
    ['lod', 'loq', 'uncertainty', 'value'].includes(name),
  );

  expect(numeric).toHaveLength(4);
  for (const [, expression] of numeric) {
    expect(expression).toMatchObject({
      kind: 'lookup',
      cases: [{ key: '', value: { path: 'unset' } }],
    });
  }
});

test('a reference value needs jurisdiction, document version and a unit beside any number', () => {
  const schema = operations.find(({ id }) => id === 'reference_value.create')?.request?.schema;
  const fields = collections.find(({ name }) => name === 'uwm_reference_values')?.fields ?? [];

  for (const name of ['jurisdiction', 'document_version', 'matrix']) {
    expect(fields).toContainEqual({ name, type: 'text', required: true });
  }
  expect(schema?.oneOf?.[1]?.required).toEqual(['value', 'unit']);
});

test('starter substances preserve reviewed identities and mark PMT only as candidates', () => {
  const classes = SUBSTANCE_CATALOG.map(({ category }) => category).join(' ');
  expect(SUBSTANCE_CATALOG).toHaveLength(17);
  for (const name of ['PFAS', 'PMT candidate', 'tire wear', 'biocide', 'pharmaceutical', 'metal']) {
    expect(classes).toContain(name);
  }
  expect(classes).toContain('transformation product');
  expect(SUBSTANCE_CATALOG.map(({ name }) => name)).toContain('6PPD-quinone');
  expect(SUBSTANCE_CATALOG.find(({ id }) => id === 'glyphosate')).toEqual({
    id: 'glyphosate',
    name: 'Glyphosate',
    aliases: 'N-(Phosphonomethyl)glycine',
    cas_number: '1071-83-6',
    identity_source: 'https://pubchem.ncbi.nlm.nih.gov/compound/Glyphosate',
    category: 'pesticide; herbicide',
    matrices: 'water',
    source_hypothesis: 'Agricultural land application',
  });

  for (const { cas_number, category, identity_source } of SUBSTANCE_CATALOG) {
    const digits = [...cas_number.replaceAll('-', '')].map(Number).reverse();
    const sum = digits.slice(1).reduce((total, digit, index) => total + digit * (index + 1), 0);
    expect(sum % 10).toBe(digits[0] ?? -1);
    expect(identity_source).toMatch(/^https:\/\//u);
    if (category.includes('PMT')) expect(category).toContain('PMT candidate');
  }
  expect(Object.keys(SUBSTANCE_CATALOG[0] ?? {})).not.toContain('value');
});
