import { expect, test } from 'bun:test';

import {
  type ComponentEventDto,
  isAppManifest,
  type SerializableValue,
  type StateAdapter,
  type UiNode,
} from '@ankhorage/contracts';
import {
  composeRuntimeCapabilityExecutor,
  createRuntimeMemoryStateAdapter,
  dispatchRuntimeComponentEvent,
} from '@ankhorage/runtime';

import { resolveTemplate } from '../src/index.js';

const API_PREFIX = 'api.acquisition.';

/** Resolve the Acquisition manifest used by every persistence assertion. */
function createManifest() {
  return resolveTemplate('business_productivity', 'acquisition').createAppManifest();
}

/** Collect every capability the manifest invokes from event bindings and screen loaders. */
function collectInvokedCapabilities(): readonly string[] {
  const manifest = createManifest();
  const events = Object.values(manifest.dataBindings ?? {}).flatMap((binding) =>
    Object.values(binding.events ?? {}).flat(),
  );
  const loaders = Object.values(manifest.screens).flatMap(({ dataLoaders }) => dataLoaders ?? []);
  return [...events.map(({ target }) => target.capability), ...loaders.map((l) => l.capability)];
}

/** Dispatch one authored event against a fake host that answers Acquisition API operations. */
async function dispatchPress(args: {
  readonly componentId: string;
  readonly state: Record<string, SerializableValue>;
  readonly api: (capability: string) => { readonly ok: boolean };
}) {
  const manifest = createManifest();
  const stateAdapter: StateAdapter = createRuntimeMemoryStateAdapter({
    initialState: { acquisition: args.state },
  });
  const calls: string[] = [];
  const executeCapability = composeRuntimeCapabilityExecutor({
    stateAdapter,
    apiCapabilityExecutor: ({ capability }) => {
      calls.push(capability);
      const result = args.api(capability);
      return Promise.resolve(
        result.ok ? { ok: true, data: null, diagnostics: [] } : { ok: false, diagnostics: [] },
      );
    },
  });
  const node: UiNode = { id: args.componentId, type: 'Button' };
  const event: ComponentEventDto<string, object> = {
    type: 'button.press',
    sourceNodeId: args.componentId,
    payload: {},
  };
  const resultSlots: Record<string, SerializableValue | undefined> = {};
  await dispatchRuntimeComponentEvent({
    dataBindings: manifest.dataBindings ?? {},
    event,
    eventName: 'press',
    executeCapability,
    node,
    resultSlots,
    stateAdapter,
    writeResultSlot: (slot, value) => {
      Object.assign(resultSlots, { [slot]: value });
    },
  });
  const status = (path: string) => {
    const result = stateAdapter.get(`acquisition.list.status.${path}`);
    return result.ok ? result.data : undefined;
  };
  return { calls, status };
}

test('Acquisition declares one shared PostgreSQL data source with its persistent collections', () => {
  const manifest = createManifest();
  const dataSources = Object.values(manifest.dataSources ?? {});

  expect(dataSources).toHaveLength(1);
  expect(dataSources[0]).toMatchObject({
    kind: 'database',
    adapter: { exportName: 'createNeonPostgresAdapter', packageName: '@ankhorage/db-postgres' },
  });
  expect(dataSources[0]?.adapter).not.toHaveProperty('config');
  expect(Object.keys(dataSources[0]?.collections ?? {})).toEqual([
    'acquisition_companies',
    'acquisition_contacts',
    'acquisition_activities',
  ]);
  expect(dataSources[0]?.collections?.acquisition_companies?.primaryKey).toBe('uid');
  expect(isAppManifest(JSON.parse(JSON.stringify(manifest)))).toBe(true);
});

test('Acquisition declares only internal database operations that match their collection and intent', () => {
  const manifest = createManifest();
  const api = manifest.infra.apis?.acquisition;
  if (api?.origin !== 'internal') throw new Error('Acquisition must declare an internal API.');
  const [dataSourceId] = Object.keys(manifest.dataSources ?? {});
  const collections = Object.keys(manifest.dataSources?.[dataSourceId ?? '']?.collections ?? {});
  const operations = Object.values(api.endpoints).flatMap((endpoint) =>
    Object.values(endpoint.operations),
  );

  expect(api.handlers).toBeUndefined();
  expect(operations.map(({ id }) => id)).toEqual([
    'company.list',
    'company.get',
    'company.create',
    'company.update',
    'company.delete',
    'contact.list',
    'contact.create',
    'activity.list',
    'activity.create',
  ]);
  for (const operation of operations) {
    expect(operation.protocol).toBe('database');
    expect(operation.database?.dataSourceId).toBe(dataSourceId);
    expect(collections).toContain(operation.database?.collection ?? '');
  }
});

test('Acquisition invokes only declared database operations and keeps list and Zefix results separate', () => {
  const manifest = createManifest();
  const declared = Object.values(manifest.infra.apis?.acquisition?.endpoints ?? {}).flatMap(
    (endpoint) => Object.keys(endpoint.operations).map((id) => `${API_PREFIX}${id}`),
  );
  const invoked = collectInvokedCapabilities().filter((id) => id.startsWith(API_PREFIX));

  expect(invoked.length).toBeGreaterThan(0);
  for (const capability of invoked) expect(declared).toContain(capability);
  expect(manifest.screens['acquisition-list']?.dataLoaders).toEqual([
    expect.objectContaining({
      capability: 'api.acquisition.company.list',
      result: 'acquisition.list.companies',
    }),
  ]);
  expect(JSON.stringify(manifest.dataBindings?.['list-table'])).not.toContain('zefix');
  expect(JSON.stringify(manifest.dataBindings?.['zefix-search-results'])).not.toContain(API_PREFIX);
});

test('Acquisition publishes its Website link and leaves Call and Email unbound without a published capability', () => {
  const manifest = createManifest();
  const serialized = JSON.stringify(manifest);

  expect(manifest.dataBindings?.['list-website-link']?.props?.href).toBeDefined();
  expect(serialized).not.toContain('tel:');
  expect(serialized).not.toContain('mailto:');
});

test('Acquisition shows saved only after the operation result is confirmed', async () => {
  const saved = await dispatchPress({
    componentId: 'company-add-to-list',
    state: { selectedCompany: { name: 'Example AG', uid: 'CHE-123.456.789' } },
    api: () => ({ ok: true }),
  });

  expect(saved.calls[0]).toBe('api.acquisition.company.create');
  expect(saved.status('add')).toBe('saved');
});

test('Acquisition shows a failed save and skips follow-up reloads when the operation is unconfirmed', async () => {
  const failed = await dispatchPress({
    componentId: 'company-add-to-list',
    state: { selectedCompany: { name: 'Example AG', uid: 'CHE-123.456.789' } },
    api: () => ({ ok: false }),
  });

  expect(failed.calls).toEqual(['api.acquisition.company.create']);
  expect(failed.status('add')).toBe('failed');
});

test('Acquisition persists a company update and reloads the record only after confirmation', async () => {
  const confirmed = await dispatchPress({
    componentId: 'list-save',
    state: { list: { activeUid: 'CHE-123.456.789', dirty: true, draft: { status: 'contacted' } } },
    api: () => ({ ok: true }),
  });
  const rejected = await dispatchPress({
    componentId: 'list-save',
    state: { list: { activeUid: 'CHE-123.456.789', dirty: true, draft: { status: 'contacted' } } },
    api: () => ({ ok: false }),
  });

  expect(confirmed.calls).toEqual([
    'api.acquisition.company.update',
    'api.acquisition.company.get',
    'api.acquisition.company.list',
  ]);
  expect(confirmed.status('company')).toBe('saved');
  expect(rejected.calls).toEqual(['api.acquisition.company.update']);
  expect(rejected.status('company')).toBe('failed');
});
