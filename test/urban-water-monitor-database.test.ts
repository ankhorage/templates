import { expect, test } from 'bun:test';

import { isAppManifest } from '@ankhorage/contracts';
import type { DataOperationConfig } from '@ankhorage/contracts/data';

import { resolveTemplate } from '../src/index.js';
import { UWM_SCIENTIFIC_EXCHANGE_PROFILE } from '../src/templates/categories/business-productivity/urban-water-monitor/constants/scientificExchangeProfile.js';
import createUrbanWaterMonitorDatabase from '../src/templates/categories/business-productivity/urban-water-monitor/createUrbanWaterMonitorDatabase.js';

const { api, dataSources } = createUrbanWaterMonitorDatabase();
const [dataSource] = Object.values(dataSources);
const collections = new Map(Object.entries(dataSource?.collections ?? {}));
const operations: readonly DataOperationConfig[] = Object.values(api.endpoints).flatMap(
  (endpoint) => Object.values(endpoint.operations),
);

/** Read the declared field names of one collection. */
function fieldNames(collection: string): readonly string[] {
  return collections.get(collection)?.fields.map(({ name }) => name) ?? [];
}

/** Read one declared operation. */
function operation(id: string): DataOperationConfig | undefined {
  return operations.find((candidate) => candidate.id === id);
}

test('Urban Water Monitor database is a portable declaration inside a valid manifest', () => {
  const manifest = resolveTemplate(
    'business_productivity',
    'urban-water-monitor',
  ).createAppManifest();

  expect(isAppManifest({ ...manifest, dataSources, apis: { [api.id]: api } })).toBe(true);
  expect(JSON.parse(JSON.stringify({ api, dataSources }))).toEqual({ api, dataSources });
});

test('every operation and relationship targets a declared collection and field', () => {
  for (const { database } of operations) {
    expect([...collections.keys()]).toContain(database?.collection ?? '');
  }
  expect(new Set(operations.map(({ id }) => id)).size).toBe(operations.length);
  expect(dataSource?.metadata).toMatchObject({
    publishedCollections: ['uwm_published_reports', 'uwm_published_datasets'],
  });

  const { relationships } = dataSource?.metadata as {
    relationships: readonly { collection: string; field: string; references: string }[];
  };
  for (const { collection, field, references } of relationships) {
    expect(fieldNames(collection)).toContain(field);
    expect(fieldNames(references)).toContain('id');
  }
});

test('scientific records are append-only and only publications and shares can be removed', () => {
  expect(operations.filter(({ intent }) => intent === 'delete').map(({ id }) => id)).toEqual([
    'published_report.delete',
    'dataset_share.delete',
    'published_dataset.delete',
  ]);
  for (const resource of [
    'environmental_observation',
    'model_estimate',
    'sample',
    'custody_event',
    'lab_result',
    'bioassay_result',
    'qa_review',
    'dataset_version',
  ]) {
    expect(operation(`${resource}.create`)).toBeDefined();
    expect(operation(`${resource}.update`)).toBeUndefined();
  }
  expect(operation('event.update')?.request?.schema).toMatchObject({
    additionalProperties: false,
    properties: { ended_at: {} },
  });
});

test('value states keep zero, non-detect, unknown and missing samples apart', () => {
  const schema = operation('lab_result.create')?.request?.schema;

  expect(schema?.properties?.value_state?.enum).toEqual([
    'quantified',
    'below_loq',
    'non_detect',
    'not_measured',
    'unknown',
  ]);
  expect(schema?.oneOf?.map(({ properties }) => properties?.value?.type)).toEqual([
    'number',
    'null',
    'null',
  ]);
  expect(collections.get('uwm_lab_results')?.fields).toContainEqual({
    name: 'value_state',
    type: 'text',
    required: true,
  });
  expect(operation('sampling_task.create')?.request?.schema?.properties?.status?.enum).toContain(
    'no_sample',
  );
});

test('measured records keep time, provenance and method apart from modelled estimates', () => {
  for (const field of [
    'source_record_id',
    'measured_at',
    'ingested_at',
    'interval_start',
    'interval_end',
    'method',
    'unit',
    'raw_value',
    'qualifier',
    'lod',
    'loq',
    'uncertainty',
    'quality_status',
    'reference_basis',
  ]) {
    expect(fieldNames('uwm_environmental_observations')).toContain(field);
  }
  expect(
    operation('environmental_observation.create')?.request?.schema?.properties?.evidence_class
      ?.enum,
  ).toEqual(['measured', 'observed']);
  expect(fieldNames('uwm_model_estimates')).toContain('model_version');
});

test('scientific metadata preserves canonical identities, historical context and limit semantics', () => {
  for (const collection of [
    'uwm_scientific_variables',
    'uwm_variable_identifiers',
    'uwm_site_identifiers',
    'uwm_site_contexts',
    'uwm_scientific_methods',
    'uwm_sensor_deployments',
    'uwm_sensor_services',
    'uwm_sensor_quality_periods',
    'uwm_source_dataset_sites',
    'uwm_scientific_contacts',
    'uwm_source_dataset_contacts',
  ])
    expect(collections.has(collection)).toBe(true);
  for (const field of [
    'valid_from',
    'valid_to',
    'coordinate_reference_system',
    'catchment_area_unit',
    'parent_location_id',
  ]) {
    expect(fieldNames('uwm_site_contexts')).toContain(field);
  }
  for (const field of ['variable_id', 'sensor_deployment_id', 'lod', 'loq', 'reporting_limit']) {
    expect(fieldNames('uwm_environmental_observations')).toContain(field);
  }
  for (const field of ['analytical_method_id', 'laboratory_id', 'reporting_limit']) {
    expect(fieldNames('uwm_lab_results')).toContain(field);
  }
  expect(operation('site_context.update')).toBeUndefined();
  expect(UWM_SCIENTIFIC_EXCHANGE_PROFILE).toMatchObject({
    version: '1.0.0',
    publishedDraft: { doi: '10.71573/py4f7005', figure: 'Figure 2' },
  });
  expect(UWM_SCIENTIFIC_EXCHANGE_PROFILE.fields.map(({ source }) => source)).toContain(
    'published_draft',
  );
  expect(UWM_SCIENTIFIC_EXCHANGE_PROFILE.fields.map(({ source }) => source)).toContain(
    'uwm_addition',
  );
});
