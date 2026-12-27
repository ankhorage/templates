import type {
  DatabaseDataSourceConfig,
  DataEndpointConfig,
  DataOperationConfig,
  DataOperationParameter,
  DataSchema,
  InternalRestApiDefinition,
} from '@ankhorage/contracts/data';
import type { DbCrudOperation, DbFieldDefinition } from '@ankhorage/contracts/db';

import { ANALYSIS_ENTITIES } from './constants/analysisEntities.js';
import { EXCHANGE_ENTITIES } from './constants/exchangeEntities.js';
import { OBSERVATION_ENTITIES } from './constants/observationEntities.js';
import { REPORT_ENTITIES } from './constants/reportEntities.js';
import { SAMPLING_ENTITIES } from './constants/samplingEntities.js';
import { SITE_ENTITIES } from './constants/siteEntities.js';
import type { UwmEntity } from './types/database.js';

/*** Create the declarative Urban Water Monitor data source and internal REST database operations. */
export default function createUrbanWaterMonitorDatabase(): {
  readonly api: InternalRestApiDefinition;
  readonly dataSources: Readonly<Record<string, DatabaseDataSourceConfig>>;
} {
  const entities: readonly UwmEntity[] = [
    ...SITE_ENTITIES,
    ...OBSERVATION_ENTITIES,
    ...SAMPLING_ENTITIES,
    ...ANALYSIS_ENTITIES,
    ...REPORT_ENTITIES,
    ...EXCHANGE_ENTITIES,
  ];
  const dataSource = createDataSource(entities);
  return { api: createApi(entities), dataSources: { [dataSource.id]: dataSource } };
}

/** Identifier of the one shared PostgreSQL data source of the Urban Water Monitor. */
const DATA_SOURCE_ID = 'urban-water-monitor-db';

/*** Declare the single PostgreSQL data source with every collection and declared relationship. */
function createDataSource(entities: readonly UwmEntity[]): DatabaseDataSourceConfig {
  return {
    id: DATA_SOURCE_ID,
    kind: 'database',
    name: 'Urban Water Monitor PostgreSQL',
    adapter: {
      id: 'urban-water-monitor-postgres',
      kind: 'database',
      packageName: '@ankhorage/db-postgres',
      exportName: 'createNeonPostgresAdapter',
    },
    endpoints: {},
    collections: Object.fromEntries(
      entities.map(({ collection }) => [collection.name, collection]),
    ),
    metadata: {
      relationships: entities.flatMap(({ collection, references }) =>
        Object.entries(references).map(([field, target]) => ({
          collection: collection.name,
          field,
          references: target,
        })),
      ),
      publishedCollections: entities
        .filter(({ published }) => published)
        .map(({ collection }) => collection.name),
    },
  };
}

/*** Declare the internal REST API whose capabilities are `api.urban-water-monitor.<operation>`. */
function createApi(entities: readonly UwmEntity[]): InternalRestApiDefinition {
  return {
    id: 'urban-water-monitor',
    name: 'Urban Water Monitor',
    origin: 'internal',
    protocol: 'rest',
    basePath: '/api/urban-water-monitor',
    endpoints: Object.fromEntries(
      entities.map((entity) => [entity.resource, createEndpoint(entity)]),
    ),
  };
}

/*** Declare the operations of one entity; only declared mutability yields update or delete. */
function createEndpoint(entity: UwmEntity): DataEndpointConfig {
  const operations = [
    createOperation(entity, 'list', 'read', 'select', {
      method: 'GET',
      path: '/',
      pagination: { kind: 'limit-offset', limitParameter: 'limit', offsetParameter: 'offset' },
      request: { parameters: createListParameters(entity) },
    }),
    createOperation(entity, 'get', 'read', 'findById', {
      method: 'GET',
      path: '/:id',
      request: { parameters: [createParameter('path', 'id', true)] },
    }),
    createOperation(entity, 'create', 'create', 'insert', {
      method: 'POST',
      path: '/',
      request: { schema: createInsertSchema(entity) },
    }),
    ...(entity.updatable.length === 0
      ? []
      : [
          createOperation(entity, 'update', 'update', 'update', {
            method: 'PATCH',
            path: '/:id',
            request: {
              parameters: [createParameter('path', 'id', true)],
              schema: createUpdateSchema(entity),
            },
          }),
        ]),
    ...(entity.removable
      ? [
          createOperation(entity, 'delete', 'delete', 'delete', {
            method: 'DELETE',
            path: '/:id',
            request: { parameters: [createParameter('path', 'id', true)] },
          }),
        ]
      : []),
  ];

  return {
    id: entity.resource,
    kind: 'database',
    path: `/${entity.resource.replaceAll('_', '-')}`,
    operations: Object.fromEntries(operations.map((operation) => [operation.id, operation])),
  };
}

/*** Declare one database operation against the collection of an entity. */
function createOperation(
  entity: UwmEntity,
  verb: string,
  intent: DataOperationConfig['intent'],
  operation: DbCrudOperation,
  details: Pick<DataOperationConfig, 'method' | 'pagination' | 'path' | 'request'>,
): DataOperationConfig {
  return {
    id: `${entity.resource}.${verb}`,
    intent,
    protocol: 'database',
    database: {
      dataSourceId: DATA_SOURCE_ID,
      collection: entity.collection.name,
      operations: [operation],
    },
    ...details,
  };
}

/*** Declare one string request parameter. */
function createParameter(
  location: DataOperationParameter['location'],
  name: string,
  required = false,
): DataOperationParameter {
  return { location, name, required, schema: { type: 'string' } };
}

/*** Declare the filter, sort and paging query parameters of a collection select. */
function createListParameters(entity: UwmEntity): readonly DataOperationParameter[] {
  return [
    createParameter('query', 'sort'),
    createParameter('query', 'limit'),
    createParameter('query', 'offset'),
    ...entity.collection.fields
      .filter(({ type }) => type !== 'json')
      .map(({ name }) => createParameter('query', `filter[${name}]`)),
    ...entity.collection.fields
      .filter(({ type }) => type === 'datetime')
      .flatMap(({ name }) => [
        createParameter('query', `filter[${name}][gte]`),
        createParameter('query', `filter[${name}][lte]`),
      ]),
  ];
}

/*** Constrain the allowed values and JSON shape of the given fields of an entity. */
function createProperties(
  entity: UwmEntity,
  fields: readonly DbFieldDefinition[],
): Readonly<Record<string, DataSchema>> {
  const choices = new Map(Object.entries(entity.choices));
  return Object.fromEntries(
    fields.map(({ name, type, required }) => {
      const allowed = choices.get(name);
      const nullable = required === true ? {} : { nullable: true };
      if (allowed !== undefined) return [name, { enum: allowed, ...nullable }];
      // The PostgreSQL adapter binds JavaScript arrays as SQL arrays, so JSON stays an object.
      return [name, type === 'json' ? { type: 'object', ...nullable } : {}];
    }),
  );
}

/*** Declare the request body rules of an insert. */
function createInsertSchema(entity: UwmEntity): DataSchema {
  return {
    type: 'object',
    properties: createProperties(entity, entity.collection.fields),
    ...(entity.variants.length === 0 ? {} : { oneOf: entity.variants }),
  };
}

/*** Declare the request body rules of an update; identity and provenance stay immutable. */
function createUpdateSchema(entity: UwmEntity): DataSchema {
  const updatable = entity.collection.fields.filter(({ name }) => entity.updatable.includes(name));
  return {
    type: 'object',
    additionalProperties: false,
    properties: createProperties(entity, updatable),
    ...(entity.variants.length === 0 ? {} : { oneOf: entity.variants }),
  };
}
