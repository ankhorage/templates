import type {
  DatabaseDataSourceConfig,
  DataEndpointConfig,
  DataOperationConfig,
  DataOperationParameter,
  InternalRestApiDefinition,
} from '@ankhorage/contracts/data';
import type { DbCollectionDefinition, DbCrudOperation } from '@ankhorage/contracts/db';

/** Identifier of the one shared PostgreSQL data source of the Acquisition workspace. */
const DATA_SOURCE_ID = 'acquisition-db';

/** Identifier of the internal REST API whose operations execute against that data source. */
const API_ID = 'acquisition';

/** One Acquisition List record per Zefix company; the Zefix UID is the natural primary key. */
const COMPANIES: DbCollectionDefinition = {
  name: 'acquisition_companies',
  primaryKey: 'uid',
  fields: [
    { name: 'uid', type: 'text', required: true },
    { name: 'name', type: 'text', required: true },
    { name: 'legal_seat', type: 'text' },
    { name: 'legal_form', type: 'text' },
    { name: 'status', type: 'text', required: true, defaultValue: 'new' },
    { name: 'website', type: 'text' },
    { name: 'follow_up_date', type: 'text' },
    { name: 'call_outcome', type: 'text' },
    { name: 'notes', type: 'text' },
  ],
};

/** Append-only contact persons of one Acquisition List company. */
const CONTACTS: DbCollectionDefinition = {
  name: 'acquisition_contacts',
  fields: [
    { name: 'company_uid', type: 'text', required: true },
    { name: 'name', type: 'text', required: true },
    { name: 'role', type: 'text' },
    { name: 'email', type: 'text' },
    { name: 'phone', type: 'text' },
  ],
};

/** Append-only, user-dated activity log of one Acquisition List company. */
const ACTIVITIES: DbCollectionDefinition = {
  name: 'acquisition_activities',
  fields: [
    { name: 'company_uid', type: 'text', required: true },
    { name: 'kind', type: 'text', required: true },
    { name: 'occurred_on', type: 'text', required: true },
    { name: 'summary', type: 'text', required: true },
  ],
};

/*** Declare one string request parameter of a database operation. */
function parameter(
  location: DataOperationParameter['location'],
  name: string,
  required = false,
): DataOperationParameter {
  return { location, name, required, schema: { type: 'string' } };
}

/*** Declare the route identifier of an operation that addresses one record. */
const ID_PARAMETER = parameter('path', 'id', true);

/*** Declare one database operation against a declared collection of the shared data source. */
function operation(
  id: string,
  intent: DataOperationConfig['intent'],
  collection: DbCollectionDefinition,
  operations: readonly DbCrudOperation[],
  details: Pick<DataOperationConfig, 'method' | 'path' | 'pagination'> & {
    readonly parameters?: readonly DataOperationParameter[];
  },
): DataOperationConfig {
  const { parameters, ...route } = details;
  return {
    id,
    intent,
    protocol: 'database',
    database: { dataSourceId: DATA_SOURCE_ID, collection: collection.name, operations },
    ...route,
    ...(parameters === undefined ? {} : { request: { parameters } }),
  };
}

/*** Declare the filter and sort query parameters of a collection select. */
function selectParameters(collection: DbCollectionDefinition): readonly DataOperationParameter[] {
  return [
    parameter('query', 'sort'),
    ...collection.fields.map(({ name }) => parameter('query', `filter[${name}]`)),
  ];
}

/*** Group declared operations into one database endpoint. */
function endpoint(
  id: string,
  path: string,
  operations: readonly DataOperationConfig[],
): DataEndpointConfig {
  return {
    id,
    kind: 'database',
    path,
    operations: Object.fromEntries(operations.map((candidate) => [candidate.id, candidate])),
  };
}

/*** Declare the single PostgreSQL data source the authenticated Worker binds through `DATABASE_URL`. */
function createDataSource(): DatabaseDataSourceConfig {
  return {
    id: DATA_SOURCE_ID,
    kind: 'database',
    name: 'Acquisition PostgreSQL',
    adapter: {
      id: 'acquisition-postgres',
      kind: 'database',
      packageName: '@ankhorage/db-postgres',
      exportName: 'createNeonPostgresAdapter',
    },
    endpoints: {},
    collections: {
      [COMPANIES.name]: COMPANIES,
      [CONTACTS.name]: CONTACTS,
      [ACTIVITIES.name]: ACTIVITIES,
    },
  };
}

/*** Declare the internal REST API whose capabilities are `api.acquisition.<operation>`. */
function createApi(): InternalRestApiDefinition {
  const endpoints = [
    endpoint('companies', '/companies', [
      operation('company.list', 'read', COMPANIES, ['select'], {
        method: 'GET',
        path: '/',
        pagination: { kind: 'limit-offset', limitParameter: 'limit', offsetParameter: 'offset' },
        parameters: [
          ...selectParameters(COMPANIES),
          parameter('query', 'limit'),
          parameter('query', 'offset'),
        ],
      }),
      operation('company.get', 'read', COMPANIES, ['findById'], {
        method: 'GET',
        path: '/:id',
        parameters: [ID_PARAMETER],
      }),
      operation('company.create', 'create', COMPANIES, ['insert'], { method: 'POST', path: '/' }),
      operation('company.update', 'update', COMPANIES, ['update'], {
        method: 'PATCH',
        path: '/:id',
        parameters: [ID_PARAMETER],
      }),
      operation('company.delete', 'delete', COMPANIES, ['delete'], {
        method: 'DELETE',
        path: '/:id',
        parameters: [ID_PARAMETER],
      }),
    ]),
    endpoint('contacts', '/contacts', [
      operation('contact.list', 'read', CONTACTS, ['select'], {
        method: 'GET',
        path: '/',
        parameters: selectParameters(CONTACTS),
      }),
      operation('contact.create', 'create', CONTACTS, ['insert'], { method: 'POST', path: '/' }),
    ]),
    endpoint('activities', '/activities', [
      operation('activity.list', 'read', ACTIVITIES, ['select'], {
        method: 'GET',
        path: '/',
        parameters: selectParameters(ACTIVITIES),
      }),
      operation('activity.create', 'create', ACTIVITIES, ['insert'], {
        method: 'POST',
        path: '/',
      }),
    ]),
  ];

  return {
    id: API_ID,
    name: 'Acquisition',
    origin: 'internal',
    protocol: 'rest',
    basePath: '/api/acquisition',
    endpoints: Object.fromEntries(endpoints.map((candidate) => [candidate.id, candidate])),
  };
}

/*** Create the declarative Acquisition data source, collections and internal REST database operations. */
export default function createAcquisitionDatabase(): {
  readonly api: InternalRestApiDefinition;
  readonly dataSources: Readonly<Record<string, DatabaseDataSourceConfig>>;
} {
  return { api: createApi(), dataSources: { [DATA_SOURCE_ID]: createDataSource() } };
}
