import { expect, test } from 'bun:test';

import type { UiNode } from '@ankhorage/contracts';

import createDataExchangeFeature from '../src/templates/categories/business-productivity/urban-water-monitor/createDataExchangeFeature.js';

const feature = createDataExchangeFeature();

/** Collect the declared screen nodes including repeated templates. */
function flatten(node: UiNode): readonly UiNode[] {
  return [
    node,
    ...(node.repeat?.empty ?? []).flatMap(flatten),
    ...(node.children ?? []).flatMap(flatten),
  ];
}

const nodes = Object.values(feature.screens).flatMap(({ root }) => flatten(root));

test('scientific metadata inspection uses the published profile and scoped owner response', () => {
  const binding = feature.dataBindings['metadata-inspect'];
  const action = binding?.events?.press?.[0];
  expect(action).toMatchObject({
    target: {
      capability: 'api.urban-water-monitor.projects.uwm.scientific-metadata.exchange',
      input: {
        profile: { kind: 'literal', value: 'uwm-scientific-metadata' },
        version: { kind: 'literal', value: '1.0.0' },
        dataset_id: { kind: 'fallback', value: { path: 'metadata.dataset.id' } },
        site_id: { kind: 'fallback', value: { path: 'metadata.site.id' } },
        time_start: { kind: 'fallback', value: { path: 'metadata.start' } },
        time_end: { kind: 'fallback', value: { path: 'metadata.end' } },
      },
      result: 'metadata.exchange',
    },
  });
  expect(feature.dataBindings['metadata-validation']?.props?.rows?.value).toEqual({
    kind: 'fallback',
    value: {
      capability: 'api.urban-water-monitor.projects.uwm.scientific-metadata.exchange',
      path: 'data.validation.fields',
      result: 'metadata.exchange',
    },
    fallback: { kind: 'literal', value: [] },
  });
  for (const category of ['what', 'where', 'how', 'log', 'find_it']) {
    expect(nodes.map(({ id }) => id)).toContain(`metadata-${category}-title`);
  }
});

test('external JSON import sends the published upload body and reports every host outcome', () => {
  expect(nodes.find(({ id }) => id === 'metadata-import-file')).toMatchObject({
    type: 'Uploader',
    props: { accept: 'application/json', type: 'file', maxSizeBytes: 10 * 1024 * 1024 },
  });
  expect(feature.dataBindings['metadata-import-file']?.events?.valueChange?.[0]).toMatchObject({
    target: {
      capability: 'state.set',
      input: {
        path: { kind: 'literal', value: 'urbanWater.metadata.importFile' },
        value: { capability: 'uploader.valueChange', path: 'payload.value' },
      },
    },
  });
  expect(feature.dataBindings['metadata-import-submit']?.events?.press?.[0]).toMatchObject({
    target: {
      capability: 'api.urban-water-monitor.projects.uwm.scientific-metadata.import',
      input: {
        body: {
          kind: 'fallback',
          value: { capability: 'state.urbanWater', path: 'metadata.importFile' },
          fallback: { kind: 'literal', value: null },
        },
      },
      result: 'metadata.import',
    },
  });
  expect(nodes.find(({ id }) => id === 'metadata-import-outcomes')?.repeat?.source).toMatchObject({
    kind: 'fallback',
    value: {
      capability: 'api.urban-water-monitor.projects.uwm.scientific-metadata.import',
      path: 'data.outcomes',
      result: 'metadata.import',
    },
    fallback: {
      value: { capability: 'runtime.eventOperation', path: 'failureDetail.outcomes' },
    },
  });
  expect(feature.dataBindings['metadata-import-outcome-row']?.props?.text?.value).toMatchObject({
    kind: 'string',
  });
});
