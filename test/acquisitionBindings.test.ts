import { expect, test } from 'bun:test';

import type { ComponentDataBindingRegistry, StateAdapter } from '@ankhorage/contracts';
import {
  createRuntimeMemoryStateAdapter,
  resolveBindingInputMapSync,
  resolveRuntimeBindingExpressionSync,
} from '@ankhorage/runtime';
import { isRecord } from '@ankhorage/utility/object';

import { resolveTemplate } from '../src/index.js';

import { isBindingInvocationEvent } from './fixtures/isBindingInvocation.js';

const selectedCompany = {
  uid: 'CHE-123.456.789',
  name: 'Example AG',
  legalSeat: 'Zurich',
  legalForm: { uid: 'CH-020.3.000.000-0' },
  status: 'ACTIVE',
};

/** Resolve cached Zefix rows through the Acquisition table binding with one reactive session state. */
function resolveAcquisitionRows(args: {
  readonly rows: readonly Record<string, string>[];
  readonly state: Record<string, string>;
}) {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const expression = manifest.dataBindings?.['zefix-search-results']?.props?.rows?.value;
  if (expression === undefined) throw new Error('Acquisition must bind result rows.');
  return resolveRuntimeBindingExpressionSync(expression, {
    resultSlots: { 'acquisition.zefix.search': args.rows },
    stateAdapter: createRuntimeMemoryStateAdapter({
      initialState: {
        acquisition: {
          lastSearchMode: args.state['acquisition.lastSearchMode'] ?? '',
          canton: args.state['acquisition.canton'] ?? '',
          status: args.state['acquisition.status'] ?? '',
        },
      },
    }),
  });
}

function resolveSelectedCompanyDetailBinding(
  componentId: string,
  binding: ComponentDataBindingRegistry[string] | undefined,
  stateAdapter: StateAdapter,
): readonly [string, unknown] {
  const expression = binding?.props?.text?.value;
  if (expression === undefined) throw new Error(`${componentId} must bind detail text.`);
  return [componentId, resolveRuntimeBindingExpressionSync(expression, { stateAdapter })];
}

/** Resolve the Company Basics entries as label and value pairs. */
function resolveSelectedCompanyBasics(
  binding: ComponentDataBindingRegistry[string] | undefined,
  stateAdapter: StateAdapter,
): readonly [string, unknown] {
  const expression = binding?.props?.items?.value;
  if (expression === undefined) throw new Error('company-basics-list must bind its items.');
  const items = resolveRuntimeBindingExpressionSync(expression, { stateAdapter });
  if (!Array.isArray(items)) throw new Error('company-basics-list must resolve to entries.');
  return [
    'company-basics-list',
    items.map((item: unknown) => (isRecord(item) ? [item.label, item.value] : item)),
  ];
}

function resolveSelectedCompanyDetailBindings(): Record<string, unknown> {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const stateAdapter = createRuntimeMemoryStateAdapter({
    initialState: {
      acquisition: {
        selectedCompany,
      },
    },
  });
  if (manifest.dataBindings === undefined)
    throw new Error('Acquisition must bind company details.');
  const detailBindings = manifest.dataBindings;

  return Object.fromEntries([
    resolveSelectedCompanyDetailBinding(
      'company-title',
      detailBindings['company-title'],
      stateAdapter,
    ),
    resolveSelectedCompanyDetailBinding('company-uid', detailBindings['company-uid'], stateAdapter),
    resolveSelectedCompanyBasics(detailBindings['company-basics-list'], stateAdapter),
  ]);
}

/** Resolve the projected LINDAS rows through their owning DataTable binding. */
function resolveLindasRows(rows: readonly Record<string, Readonly<{ value: string }>>[]) {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const expression = manifest.dataBindings?.['lindas-discovery-results']?.props?.rows?.value;
  if (expression === undefined) throw new Error('Acquisition must bind LINDAS discovery rows.');
  return resolveRuntimeBindingExpressionSync(expression, {
    resultSlots: { 'acquisition.lindas.discovery': { results: { bindings: rows } } },
  });
}

/** Resolve the fixed-shape LINDAS request input before it reaches the trusted Worker. */
function resolveLindasDiscoveryInput(lindas: Record<string, string> = {}) {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const discovery = manifest.dataBindings?.['lindas-discover']?.events?.press
    ?.filter(isBindingInvocationEvent)
    .find(({ target }) => target.capability === 'api.lindas-zefix.company.discover');
  if (discovery === undefined) throw new Error('Acquisition must declare LINDAS discovery.');
  return resolveBindingInputMapSync(discovery.target.input, {
    stateAdapter: createRuntimeMemoryStateAdapter({ initialState: { acquisition: { lindas } } }),
  });
}

test('Acquisition locally filters only full-company UID results reactively', () => {
  const rows: readonly Record<string, string>[] = [
    { canton: 'ZH', status: 'ACTIVE', uid: 'CHE-1' },
    { canton: 'ZH', status: 'CANCELLED', uid: 'CHE-2' },
    { canton: 'BE', status: 'ACTIVE', uid: 'CHE-3' },
    { status: 'ACTIVE', uid: 'CHE-4' },
  ];
  const nameState = {
    'acquisition.canton': 'ZH',
    'acquisition.lastSearchMode': 'name',
    'acquisition.status': 'active',
  };
  const uidState = { ...nameState, 'acquisition.lastSearchMode': 'uid' };

  expect(resolveAcquisitionRows({ state: nameState, rows })).toEqual(rows);
  expect(resolveAcquisitionRows({ state: uidState, rows })).toEqual([
    { uid: 'CHE-1', canton: 'ZH', status: 'ACTIVE' },
  ]);
  expect(
    resolveAcquisitionRows({
      state: { ...uidState, 'acquisition.canton': '', 'acquisition.status': 'all' },
      rows,
    }),
  ).toEqual(rows);
});

test('Acquisition projects the bounded LINDAS response and excludes rows without a UID', () => {
  expect(
    resolveLindasRows([
      {
        canton: { value: 'https://ld.admin.ch/canton/2' },
        legalName: { value: 'Example AG' },
        municipalityName: { value: 'Bern' },
        uid: { value: 'CHE-123.456.789' },
      },
      { legalName: { value: 'Unidentified AG' }, municipalityName: { value: 'Bern' } },
    ]),
  ).toEqual([
    {
      canton: 'https://ld.admin.ch/canton/2',
      legalSeat: 'Bern',
      name: 'Example AG',
      uid: 'CHE-123.456.789',
    },
  ]);
});

test('Acquisition sends arbitrary numeric FSO identifiers and offsets to the trusted Worker', () => {
  expect(resolveLindasDiscoveryInput()).toEqual({ cantonId: 2, limit: 25, offset: 0 });
  expect(
    resolveLindasDiscoveryInput({ cantonId: '3', municipalityId: '1061', offset: '125' }),
  ).toEqual({ cantonId: 3, limit: 25, municipalityId: 1061, offset: 125 });
});

test('Acquisition keeps a municipality scoped to the selected canton', () => {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const cantonChange = manifest.dataBindings?.['lindas-canton']?.events?.valueChange;
  const municipalityChange = manifest.dataBindings?.['lindas-municipality']?.events?.changeText;

  expect(cantonChange).toContainEqual({
    target: {
      capability: 'state.delete',
      input: { path: { kind: 'literal', value: 'acquisition.lindas.municipalityId' } },
    },
  });
  expect(JSON.stringify(municipalityChange)).not.toContain('acquisition.lindas.cantonId');
});

test('Acquisition activates one company independently of checkbox selection', () => {
  const bindings = resolveTemplate('business_productivity', 'acquisition').createAppManifest()
    .dataBindings?.['zefix-search-results'];
  const activation = bindings?.events?.rowActivate;

  expect(bindings?.props?.activeRowId).toMatchObject({
    value: {
      kind: 'fallback',
      value: { capability: 'state.acquisition', path: 'activeCompanyUid' },
    },
  });
  expect(bindings?.props).not.toHaveProperty('selectedRowIds');
  expect(bindings?.events).not.toHaveProperty('selectionChange');
  expect(activation).toHaveLength(5);
  expect(activation?.[0]).toMatchObject({
    target: { capability: 'api.zefix.company.get-by-uid' },
    when: { operator: 'neq' },
  });
  expect(JSON.stringify(activation?.[1])).toContain('acquisition.selectedCompany');
  expect(JSON.stringify(activation?.[2])).toContain('acquisition.activeCompanyUid');
  expect(JSON.stringify(activation?.[3])).toContain('acquisition.activePane');
  expect(JSON.stringify(activation?.[4])).toContain('acquisition.list.status.add');
  expect(JSON.stringify(bindings?.props?.rows)).toContain('"kind":"filter"');
});

test('Acquisition resolves detail projections from the selected company object', () => {
  expect(resolveSelectedCompanyDetailBindings()).toEqual({
    'company-title': 'Example AG',
    'company-uid': 'CHE-123.456.789',
    'company-basics-list': [
      ['Company name', 'Example AG'],
      ['UID', 'CHE-123.456.789'],
      ['Location', 'Zurich'],
      ['Legal form', 'CH-020.3.000.000-0'],
      ['Status', 'ACTIVE'],
    ],
  });
});

/** Resolve the name-search request body for one Acquisition session state adapter. */
function resolveNameSearchBodyFrom(stateAdapter: StateAdapter): unknown {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const search = manifest.dataBindings?.['company-search']?.events?.submit
    ?.filter(isBindingInvocationEvent)
    .find(({ target }) => target.capability === 'api.zefix.company.search');
  if (search === undefined) throw new Error('Acquisition must declare the name search.');
  const input = resolveBindingInputMapSync(search.target.input, { stateAdapter });
  return isRecord(input) ? input.body : undefined;
}

/** Resolve the name-search request body for plain Acquisition session values. */
function resolveNameSearchBody(acquisition: Record<string, string>): unknown {
  return resolveNameSearchBodyFrom(
    createRuntimeMemoryStateAdapter({
      initialState: { acquisition: { searchQuery: 'Example', ...acquisition } },
    }),
  );
}

test('Acquisition omits legalFormUid from the name search until a legal form is selected', () => {
  expect(resolveNameSearchBody({})).not.toHaveProperty('legalFormUid');
  expect(resolveNameSearchBody({ legalForm: 'CH01' })).toMatchObject({ legalFormUid: 'CH01' });
});

test('Acquisition clears the legal-form filter by deleting its session state', () => {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const clear = manifest.dataBindings?.['filter-legal-form-clear']?.events?.press;
  const stateAdapter = createRuntimeMemoryStateAdapter({
    initialState: { acquisition: { legalForm: 'CH01', searchQuery: 'Example' } },
  });

  expect(clear).toEqual([
    {
      target: {
        capability: 'state.delete',
        input: { path: { kind: 'literal', value: 'acquisition.legalForm' } },
      },
    },
  ]);
  expect(stateAdapter.delete?.('acquisition.legalForm').ok).toBe(true);
  expect(resolveNameSearchBodyFrom(stateAdapter)).not.toHaveProperty('legalFormUid');
});

test('Acquisition stores a legal-form selection only when the option carries a UID', () => {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const change = manifest.dataBindings?.['filter-legal-form']?.events?.valueChange?.[0];

  expect(change?.when).toEqual({
    source: { capability: 'select.valueChange', path: 'payload.value' },
    operator: 'exists',
  });
});

test('Acquisition exposes only identified legal-form options with a label fallback', () => {
  const manifest = resolveTemplate('business_productivity', 'acquisition').createAppManifest();
  const options = manifest.dataBindings?.['filter-legal-form']?.props?.options?.value;

  expect(options).toMatchObject({
    kind: 'filter',
    source: {
      kind: 'project',
      source: { kind: 'filter', existence: [{ operator: 'exists', path: 'uid' }] },
      fields: { label: 'name.en', value: 'uid' },
      fallbacks: { label: ['name.de', 'name.fr', 'name.it'] },
    },
    existence: [
      { operator: 'exists', path: 'value' },
      { operator: 'exists', path: 'label' },
    ],
  });
});
