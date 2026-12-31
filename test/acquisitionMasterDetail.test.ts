import { expect, test } from 'bun:test';

import { createNavigatorPlan } from '@ankhorage/navigator';

import { resolveTemplate } from '../src/index.js';

import { createAcquisitionRuntime } from './fixtures/createAcquisitionRuntime.js';

/** Resolve the Acquisition manifest under test. */
function createManifest() {
  return resolveTemplate('business_productivity', 'acquisition').createAppManifest();
}

test('each flow declares one master and one dynamic detail view in one split-capable stack', () => {
  const manifest = createManifest();
  const serialized = JSON.stringify(manifest.screens);

  for (const size of ['compact', 'medium', 'expanded'] as const) {
    const plan = createNavigatorPlan(manifest.navigator, {
      platform: 'web',
      responsiveSize: size,
      expoRouterVersion: '57.0.18',
    });
    expect(plan.diagnostics).toEqual([]);
  }
  expect(Object.keys(manifest.screens)).toEqual([
    'sign-in',
    'acquisition',
    'acquisition-company',
    'acquisition-list',
    'acquisition-list-company',
  ]);
  expect(serialized).not.toContain('"type":"MasterDetail"');
  expect(serialized).not.toContain('"type":"DataTable"');
});

test('master screens bound one virtualized list without an enclosing scroll view', () => {
  const manifest = createManifest();

  for (const screenId of ['acquisition', 'acquisition-list']) {
    const screen = new Map(Object.entries(manifest.screens)).get(screenId);
    const serialized = JSON.stringify(screen);
    expect(screen?.root.props).toMatchObject({ scroll: false });
    expect(serialized).toContain('"type":"FlatList"');
    expect(serialized).not.toContain('"type":"ScrollView"');
    expect(serialized).not.toContain('"text":"Back');
  }
});

test('detail screens load by route UID and use the leading AppBar back action', async () => {
  const runtime = createAcquisitionRuntime();
  const loaders = runtime.manifest.screens['acquisition-company']?.dataLoaders;

  expect(loaders?.map(({ capability }) => capability)).toEqual([
    'api.zefix.company.get-by-uid',
    'api.lindas-zefix.company.search-by-uid',
  ]);
  expect(JSON.stringify(loaders)).toContain('"path":"params.uid"');
  expect(runtime.resolve('company-app-bar', 'showBack', { route: { canGoBack: true } })).toBe(true);
  expect(runtime.resolve('company-app-bar', 'showBack')).toBe(false);

  await runtime.dispatch('company-app-bar', 'back', 'appBar.back');
  await runtime.dispatch('list-company-app-bar', 'back', 'appBar.back');

  expect(runtime.calls).toEqual([
    { capability: 'navigator.back', input: { fallback: { route: 'companies' } } },
    { capability: 'navigator.back', input: { fallback: { route: 'list-companies' } } },
  ]);
});

test('company detail fills gaps from LINDAS and states partial data', () => {
  const runtime = createAcquisitionRuntime();
  runtime.resultSlots['acquisition.lindas.company'] = [
    { uid: 'CHE123456789', legalName: 'Registry AG', municipalityName: 'Bern' },
  ];

  expect(runtime.resolve('company-title', 'text')).toBe('Registry AG');
  expect(runtime.resolve('company-source', 'text')).toBe(
    'Zefix detail is unavailable. Showing the published LINDAS data.',
  );

  runtime.resultSlots['acquisition.zefix.company'] = [
    { uid: 'CHE-123.456.789', name: 'Example AG' },
  ];

  expect(runtime.resolve('company-title', 'text')).toBe('Example AG');
  expect(runtime.resolve('company-source', 'text')).toBe('Source: Zefix');
});
