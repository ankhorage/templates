import { expect, test } from 'bun:test';

import type { SerializableValue } from '@ankhorage/contracts';
import { resolveRuntimeBindingExpressionSync } from '@ankhorage/runtime';

import {
  createAcquisitionRuntime,
  type RecordedCall,
} from './fixtures/createAcquisitionRuntime.js';

const zefixCompany = {
  canton: 'ZH',
  legalSeat: 'Zurich',
  name: 'Example AG',
  status: 'ACTIVE',
  uid: 'CHE-123.456.789',
};

/** Answer the federated providers with one shared and one LINDAS-only company. */
function respond({ capability }: RecordedCall): SerializableValue {
  if (capability.startsWith('api.zefix.')) return [zefixCompany];
  const lindas = [
    { legalName: 'Example Registry AG', municipalityName: 'Zuerich', uid: 'CHE123456789' },
    { legalName: 'Other AG', municipalityName: 'Bern', uid: 'CHE999999999' },
  ];
  if (capability !== 'api.lindas-zefix.company.discover') return lindas;
  return { results: { bindings: [{ uid: { value: 'CHE111111111' } }] } };
}

/** Commit one search through the authored SearchInput events. */
async function search(runtime: ReturnType<typeof createAcquisitionRuntime>, query: string) {
  await runtime.dispatch('company-search', 'valueChange', 'searchInput.valueChange', {
    value: query,
  });
  await runtime.dispatch('company-search', 'submit', 'searchInput.submit', { value: query });
}

/** Read the retained federated search result. */
function searchResult(runtime: ReturnType<typeof createAcquisitionRuntime>): unknown {
  return runtime.resultSlots['acquisition.search'];
}

/** Resolve the rows the virtualized list renders from the retained result. */
function rows(runtime: ReturnType<typeof createAcquisitionRuntime>): unknown {
  const list = runtime.manifest.screens.acquisition?.root.children?.[1]?.children?.at(-1);
  if (list?.repeat?.source === undefined) throw new Error('Companies must repeat its results.');
  return resolveRuntimeBindingExpressionSync(list.repeat.source, {
    resultSlots: runtime.resultSlots,
    stateAdapter: runtime.stateAdapter,
  });
}

test('typing alone sends no provider request', async () => {
  const runtime = createAcquisitionRuntime(respond);

  await runtime.dispatch('company-search', 'valueChange', 'searchInput.valueChange', {
    value: 'Example',
  });

  expect(runtime.calls).toEqual([]);
  expect(runtime.resolve('company-search', 'value')).toBe('Example');
});

test('a name searches both providers and merges by UID with Zefix first', async () => {
  const runtime = createAcquisitionRuntime(respond);

  await search(runtime, ' Example ');

  expect(runtime.calls).toEqual([
    { capability: 'api.zefix.company.search', input: { activeOnly: true, name: 'Example' } },
    {
      capability: 'api.lindas-zefix.company.search-by-text',
      input: { limit: 25, offset: 0, text: 'Example' },
    },
  ]);
  expect(rows(runtime)).toMatchObject([
    { sources: ['Zefix', 'LINDAS'], value: { legalSeat: 'Zurich', name: 'Example AG' } },
    { sources: ['LINDAS'], value: { name: 'Other AG' } },
  ]);
  expect(rows(runtime)).toHaveLength(2);
  expect(runtime.resolve('search-count', 'text')).toBe('2 companies');
});

test('a UID in any spelling uses the canonical UID operations', async () => {
  const runtime = createAcquisitionRuntime(respond);

  await search(runtime, 'che-123.456.789');

  expect(runtime.calls).toEqual([
    { capability: 'api.zefix.company.get-by-uid', input: { id: 'CHE123456789' } },
    {
      capability: 'api.lindas-zefix.company.search-by-uid',
      input: { limit: 25, uid: 'CHE123456789' },
    },
  ]);
});

test('a name below the Zefix minimum length reaches no provider', async () => {
  const runtime = createAcquisitionRuntime(respond);

  await search(runtime, 'ab');

  expect(runtime.calls).toEqual([]);
  expect(searchResult(runtime)).toMatchObject({ status: 'idle', items: [] });
});

test('end reached continues only the paged LINDAS provider', async () => {
  const runtime = createAcquisitionRuntime(respond);
  await search(runtime, 'Example');

  await runtime.dispatch('search-results', 'endReached', 'flatList.endReached');

  expect(runtime.calls.slice(2)).toEqual([
    {
      capability: 'api.lindas-zefix.company.search-by-text',
      input: { limit: 25, offset: 2, text: 'Example' },
    },
  ]);
  expect(rows(runtime)).toHaveLength(2);
});

test('the legal-form filter reaches Zefix, skips LINDAS truthfully and clears again', async () => {
  const runtime = createAcquisitionRuntime(respond);
  await search(runtime, 'Example');

  await runtime.dispatch('filter-legal-form', 'valueChange', 'select.valueChange', {
    value: 'CH-AG',
  });

  expect(runtime.calls.slice(2)).toEqual([
    {
      capability: 'api.zefix.company.search',
      input: { activeOnly: true, legalFormUid: 'CH-AG', name: 'Example' },
    },
  ]);
  expect(runtime.resolve('search-lindas-notice', 'text')).toBe(
    'LINDAS cannot filter by legal form and was not searched.',
  );

  await runtime.dispatch('filter-legal-form', 'clear', 'select.clear');

  expect(runtime.calls.slice(3).map(({ capability }) => capability)).toEqual([
    'api.zefix.company.search',
    'api.lindas-zefix.company.search-by-text',
  ]);
  expect(runtime.resolve('filter-legal-form', 'value')).toBe('');
  expect(runtime.resolve('search-lindas-notice', 'text')).toBe('');
});

test('canton and status map to each provider vocabulary', async () => {
  const runtime = createAcquisitionRuntime(respond);
  await search(runtime, 'Example');
  await runtime.dispatch('filter-status', 'valueChange', 'select.valueChange', { value: 'all' });

  await runtime.dispatch('filter-canton', 'valueChange', 'select.valueChange', { value: 'BE' });

  expect(runtime.calls.slice(-2)).toEqual([
    {
      capability: 'api.zefix.company.search',
      input: { activeOnly: false, canton: 'BE', name: 'Example' },
    },
    {
      capability: 'api.lindas-zefix.company.search-by-text',
      input: { cantonId: 2, limit: 25, offset: 0, text: 'Example' },
    },
  ]);
});

test('no canton, All cantons and a cleared canton omit the canton from both providers', async () => {
  const runtime = createAcquisitionRuntime(respond);
  const unrestricted = [
    { capability: 'api.zefix.company.search', input: { activeOnly: true, name: 'Example' } },
    {
      capability: 'api.lindas-zefix.company.search-by-text',
      input: { limit: 25, offset: 0, text: 'Example' },
    },
  ];

  await search(runtime, 'Example');
  expect(runtime.calls.slice(-2)).toStrictEqual(unrestricted);

  await runtime.dispatch('filter-canton', 'valueChange', 'select.valueChange', { value: 'BE' });
  await runtime.dispatch('filter-canton', 'valueChange', 'select.valueChange', { value: '' });
  expect(runtime.calls.slice(-2)).toStrictEqual(unrestricted);

  await runtime.dispatch('filter-canton', 'valueChange', 'select.valueChange', { value: 'BE' });
  await runtime.dispatch('filter-canton', 'clear', 'select.clear');
  expect(runtime.calls.slice(-2)).toStrictEqual(unrestricted);
});

test('a UID result outside the selected canton is hidden without affecting name results', async () => {
  const runtime = createAcquisitionRuntime((call) =>
    call.capability.startsWith('api.zefix.')
      ? [zefixCompany]
      : [{ uid: 'CHE123456789', legalName: 'Example Registry AG' }],
  );
  await runtime.dispatch('filter-canton', 'valueChange', 'select.valueChange', { value: 'BE' });

  await search(runtime, 'CHE123456789');
  expect(rows(runtime)).toEqual([]);

  await search(runtime, 'Example');
  expect(rows(runtime)).toHaveLength(1);
});

test('a failing provider is reported while the other results remain', async () => {
  const runtime = createAcquisitionRuntime((call) =>
    call.capability.startsWith('api.lindas-zefix.') ? undefined : [zefixCompany],
  );

  await search(runtime, 'Example');

  expect(rows(runtime)).toHaveLength(1);
  expect(runtime.resolve('search-lindas-notice', 'text')).toBe(
    'LINDAS results are unavailable right now.',
  );
  expect(runtime.resolve('search-zefix-notice', 'text')).toBe('');
});

test('clearing the search cancels the committed query without a provider request', async () => {
  const runtime = createAcquisitionRuntime(respond);
  await search(runtime, 'Example');

  await runtime.dispatch('company-search', 'clear', 'searchInput.clear');

  expect(runtime.calls).toHaveLength(2);
  expect(searchResult(runtime)).toMatchObject({ status: 'idle', items: [] });
  expect(runtime.resolve('company-search', 'value')).toBe('');
});

test('location browsing queries LINDAS with the FSO canton and municipality numbers', async () => {
  const runtime = createAcquisitionRuntime(respond);
  await runtime.dispatch('filter-canton', 'valueChange', 'select.valueChange', { value: 'ZH' });
  await runtime.dispatch('filter-municipality', 'changeText', 'textInput.changeText', {
    value: '121',
  });

  await runtime.dispatch('filter-browse-location', 'press', 'button.press');

  expect(runtime.calls).toEqual([
    {
      capability: 'api.lindas-zefix.company.discover',
      input: { cantonId: 1, limit: 25, municipalityId: 121, offset: 0 },
    },
  ]);
  expect(rows(runtime)).toMatchObject([{ value: { uid: 'CHE111111111' } }]);
});

test('a result row opens the company route with its UID and highlights the routed row', async () => {
  const runtime = createAcquisitionRuntime(respond);
  const match = { value: { uid: 'CHE-123.456.789' } };

  await runtime.dispatch('search-result-open', 'press', 'pressable.press', {}, { match });

  expect(runtime.calls).toEqual([
    {
      capability: 'navigator.navigate',
      input: { route: 'company', params: { uid: 'CHE-123.456.789' } },
    },
  ]);
  const route = { params: { uid: 'CHE-123.456.789' } };
  expect(runtime.resolve('search-result-row', 'borderColor', { context: { match }, route })).toBe(
    'primary',
  );
  expect(runtime.resolve('search-result-row', 'borderColor', { context: { match } })).toBe(
    'border',
  );
});
