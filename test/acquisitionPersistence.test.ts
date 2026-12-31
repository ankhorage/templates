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
  resolveRuntimeBindingExpressionSync,
} from '@ankhorage/runtime';

import { resolveTemplate } from '../src/index.js';

import { isBindingInvocationEvent } from './fixtures/isBindingInvocation.js';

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
  return [
    ...events.filter(isBindingInvocationEvent).map(({ target }) => target.capability),
    ...loaders.map((loader) => loader.capability),
  ];
}

/** Dispatch one authored event against a fake host that answers Acquisition API operations. */
async function dispatchPress(args: {
  readonly componentId: string;
  readonly results?: Record<string, SerializableValue>;
  readonly state?: Record<string, SerializableValue>;
  readonly api: (capability: string) => { readonly ok: boolean };
}) {
  const manifest = createManifest();
  const stateAdapter: StateAdapter = createRuntimeMemoryStateAdapter({
    initialState: { acquisition: args.state ?? {} },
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
  const resultSlots: Record<string, SerializableValue | undefined> = { ...args.results };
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
  expect(JSON.stringify(manifest.dataBindings?.['list-company-row-open'])).not.toContain('zefix');
  expect(JSON.stringify(manifest.dataBindings?.['search-result-open'])).not.toContain(API_PREFIX);
});

/** Resolve one Link prop binding of a contact exactly as the Runtime does for a repeated item. */
function resolveContactLink(componentId: string, prop: 'disabled' | 'href', contact: object) {
  const props = Object.entries(createManifest().dataBindings ?? {}).find(
    ([id]) => id === componentId,
  )?.[1].props;
  const binding = prop === 'href' ? props?.href : props?.disabled;
  if (binding === undefined) throw new Error(`Missing ${prop} binding on ${componentId}.`);
  return resolveRuntimeBindingExpressionSync(binding.value, { context: { contact } });
}

test('Acquisition binds Call and Email links to stored contact values with tel: and mailto:', () => {
  const contact = { email: 'eva@example.ch', name: 'Eva', phone: '+41791234567' };

  expect(resolveContactLink('list-contact-call', 'href', contact)).toBe('tel:+41791234567');
  expect(resolveContactLink('list-contact-mail', 'href', contact)).toBe('mailto:eva@example.ch');
  expect(resolveContactLink('list-contact-call', 'disabled', contact)).toBe(false);
  expect(resolveContactLink('list-contact-mail', 'disabled', contact)).toBe(false);
});

test('Acquisition creates no active Call or Email link for missing contact values', () => {
  for (const contact of [{ name: 'Eva' }, { email: '  ', name: 'Eva', phone: '', x: null }]) {
    for (const id of ['list-contact-call', 'list-contact-mail']) {
      expect(resolveContactLink(id, 'href', contact)).toBe('');
      expect(resolveContactLink(id, 'disabled', contact)).toBe(true);
    }
  }
});

/** Resolve one bound prop of the persisted list screen for a confirmed company record. */
function resolveListProp(
  componentId: string,
  prop: 'children' | 'items' | 'text',
  resultSlots: Record<string, SerializableValue>,
): unknown {
  const props = Object.entries(createManifest().dataBindings ?? {}).find(
    ([id]) => id === componentId,
  )?.[1].props;
  const binding = Object.entries(props ?? {}).find(([name]) => name === prop)?.[1];
  if (binding === undefined) throw new Error(`Missing ${prop} binding on ${componentId}.`);
  return resolveRuntimeBindingExpressionSync(binding.value, { resultSlots });
}

test('Acquisition labels persisted company basics, status and count from confirmed records', () => {
  const data = { legal_seat: 'Wetzikon', name: 'Example AG', status: 'follow-up', uid: 'CHE-1' };
  const record = { 'acquisition.list.company': { data } };

  expect(resolveListProp('list-company-status', 'children', record)).toBe('Follow-up');
  expect(resolveListProp('list-company-basics', 'items', record)).toMatchObject([
    { label: 'Company name', value: 'Example AG' },
    { label: 'UID', value: 'CHE-1' },
    { label: 'Location', value: 'Wetzikon' },
    { label: 'Legal form', value: 'Legal form unavailable.' },
    { label: 'Website', value: 'No website' },
    { label: 'Status', value: 'Follow-up' },
  ]);
  expect(
    resolveListProp('list-count', 'text', { 'acquisition.list.companies': { data: [data] } }),
  ).toBe('1 company');
  expect(
    resolveListProp('list-count', 'text', { 'acquisition.list.companies': { data: [data, data] } }),
  ).toBe('2 companies');
});

test('Acquisition publishes its Website link and shows the neutral image in every persisted row', () => {
  const manifest = createManifest();
  const list = manifest.screens['acquisition-list'];
  const serialized = JSON.stringify(list);

  expect(manifest.dataBindings?.['list-website-link']?.props?.href).toBeDefined();
  expect(serialized).toContain('"id":"list-companies"');
  expect(serialized).toContain('"itemAlias":"company"');
  expect(serialized).toContain('"id":"list-company-row-mark"');
  expect(serialized).not.toContain('"type":"DataTable"');
  expect(manifest.screens['acquisition-list-company']?.dataLoaders?.[0]?.capability).toBe(
    'api.acquisition.company.get',
  );
});

test('Acquisition shows saved only after the operation result is confirmed', async () => {
  const saved = await dispatchPress({
    componentId: 'company-add-to-list',
    results: { 'acquisition.zefix.company': [{ name: 'Example AG', uid: 'CHE-123.456.789' }] },
    api: () => ({ ok: true }),
  });

  expect(saved.calls[0]).toBe('api.acquisition.company.create');
  expect(saved.status('add')).toBe('saved');
});

test('Acquisition shows a failed save and skips follow-up reloads when the operation is unconfirmed', async () => {
  const failed = await dispatchPress({
    componentId: 'company-add-to-list',
    results: { 'acquisition.zefix.company': [{ name: 'Example AG', uid: 'CHE-123.456.789' }] },
    api: () => ({ ok: false }),
  });

  expect(failed.calls).toEqual(['api.acquisition.company.create']);
  expect(failed.status('add')).toBe('failed');
});

test('Acquisition persists a company update and reloads the record only after confirmation', async () => {
  const confirmed = await dispatchPress({
    componentId: 'list-save',
    state: { list: { dirty: true, draft: { status: 'contacted' } } },
    results: { 'acquisition.list.company': { data: { uid: 'CHE-123.456.789' } } },
    api: () => ({ ok: true }),
  });
  const rejected = await dispatchPress({
    componentId: 'list-save',
    state: { list: { dirty: true, draft: { status: 'contacted' } } },
    results: { 'acquisition.list.company': { data: { uid: 'CHE-123.456.789' } } },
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

/** Resolve the border colour of one repeated company row for the given routed company UID. */
function resolveRowBorder(company: object, uid?: string): unknown {
  const binding = createManifest().dataBindings?.['list-company-row']?.props?.borderColor;
  if (binding === undefined) throw new Error('Missing borderColor binding on list-company-row.');
  return resolveRuntimeBindingExpressionSync(binding.value, {
    capabilityValues: uid === undefined ? {} : { 'navigator.route': { params: { uid } } },
    context: { company },
  });
}

test('Acquisition highlights only the company row whose UID is the routed company', () => {
  const selected = { name: 'Example AG', uid: 'CHE-123.456.789' };
  const other = { name: 'Other AG', uid: 'CHE-987.654.321' };

  expect(resolveRowBorder(selected, selected.uid)).toBe('primary');
  expect(resolveRowBorder(other, selected.uid)).toBe('border');
  expect(resolveRowBorder(selected)).toBe('border');
});
