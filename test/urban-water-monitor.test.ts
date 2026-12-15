import { existsSync } from 'node:fs';

import { expect, test } from 'bun:test';

import { createNavigatorPlan } from '@ankhorage/navigator';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';

import { createTemplateArtifact, resolveTemplate, validateTemplateManifest } from '../src/index';

const TEMPLATE_CATEGORY = 'business_productivity';
const TEMPLATE_SLUG = 'urban-water-monitor';

function urbanWaterMonitor() {
  return resolveTemplate(TEMPLATE_CATEGORY, TEMPLATE_SLUG).createAppManifest();
}

test('Urban Water Monitor is discovered through the filesystem catalog', () => {
  expect(resolveTemplate(TEMPLATE_CATEGORY, TEMPLATE_SLUG)).toMatchObject({
    name: 'Urban Water Monitor',
    selector: 'business_productivity/urban-water-monitor',
    sourceRoot: 'src/templates/categories/business-productivity/urban-water-monitor',
  });
});

test('Urban Water Monitor keeps seven product screens and five primary destinations', () => {
  const manifest = urbanWaterMonitor();
  const primaryRoutes = manifest.navigator.routes[0]?.navigator?.routes ?? [];

  for (const screenId of [
    'dashboard',
    'map',
    'events',
    'campaigns',
    'field-capture',
    'results',
    'profile',
  ]) {
    expect(Object.hasOwn(manifest.screens, screenId)).toBe(true);
  }
  expect(primaryRoutes.map((route) => route.name)).toEqual([
    'dashboard',
    'map',
    'capture',
    'campaigns',
    'profile',
  ]);
  const detailRouteNames = manifest.navigator.routes.slice(1).map((route) => route.name);
  expect(detailRouteNames.includes('events')).toBe(true);
  expect(detailRouteNames.includes('results')).toBe(true);
  expect(validateTemplateManifest(manifest, 'release')).toMatchObject({
    status: 'ready',
    diagnostics: [],
  });
});

interface MarkerRecord {
  readonly id: string;
}

interface MarkerLookup {
  readonly cases: readonly {
    readonly key: string;
    readonly value: { readonly value: readonly MarkerRecord[] };
  }[];
}

function mapNode() {
  return urbanWaterMonitor().screens.map?.root.children?.find(({ id }) => id === 'map-view');
}

test('Urban Water Monitor renders an interactive released Map with authored camera and markers', () => {
  const manifest = urbanWaterMonitor();
  const node = mapNode();
  const markers = node?.props?.markers as readonly MarkerRecord[];

  expect(ZORA_COMPONENT_META.Map).toBeDefined();
  expect(manifest.screens.map?.root.children?.some(({ id }) => id === 'map-image')).toBe(false);
  expect(node).toMatchObject({
    type: 'Map',
    props: {
      camera: { center: { latitude: 47.3772, longitude: 8.5405 }, zoom: 13 },
      selectedMarkerId: 'riverside-park',
      height: 360,
    },
  });
  expect(markers.map(({ id }) => id)).toEqual([
    'riverside-park',
    'canal-lock',
    'stormwater-outfall',
    'litter-hotspot',
    'wetland-restoration',
  ]);
  expect(JSON.stringify(manifest)).not.toContain('@ankhorage/maps');
});

test('Urban Water Monitor authors only props declared by the released Map metadata', () => {
  const declared = Object.keys(ZORA_COMPONENT_META.Map?.props ?? {});

  expect(Object.keys(mapNode()?.props ?? {}).filter((name) => !declared.includes(name))).toEqual(
    [],
  );
});

test('Urban Water Monitor binds the released marker press event to selection state', () => {
  const mapBinding = urbanWaterMonitor().dataBindings?.['map-view'];

  expect(urbanWaterMonitor().state).toMatchObject({ provider: 'legend' });
  expect(Object.keys(ZORA_COMPONENT_META.Map?.events ?? {})).toContain('markerPress');
  expect(mapBinding?.events?.markerPress?.[0]?.target).toMatchObject({
    capability: 'state.set',
    input: { value: { capability: 'map.markerPress', path: 'payload.id' } },
  });
});

test('Urban Water Monitor filters markers for Monitoring, Issues and Projects', () => {
  const manifest = urbanWaterMonitor();
  const filters = manifest.screens.map?.root.children?.find(({ id }) => id === 'map-filters');
  const items = filters?.props?.items as readonly { value: string }[];
  const lookup = manifest.dataBindings?.['map-view']?.props?.markers
    ?.value as unknown as MarkerLookup;
  const idsFor = (key: string) =>
    lookup.cases.find((candidate) => candidate.key === key)?.value.value.map(({ id }) => id);

  expect(items.map(({ value }) => value)).toEqual(['all', 'monitoring', 'issues', 'projects']);
  expect(manifest.dataBindings?.['map-filters']?.events?.valueChange).toBeDefined();
  expect(idsFor('monitoring')).toEqual(['riverside-park', 'canal-lock']);
  expect(idsFor('issues')).toEqual(['stormwater-outfall', 'litter-hotspot']);
  expect(idsFor('projects')).toEqual(['wetland-restoration']);
});

test('Urban Water Monitor keeps selected-site provenance and the static asset only on site detail', () => {
  const manifest = urbanWaterMonitor();

  expect(JSON.stringify(manifest.dataBindings?.['map-site-summary'])).toContain(
    'not a verified measurement',
  );
  expect(JSON.stringify(manifest.dataBindings?.['map-nitrate'])).toContain('laboratory result');
  expect(JSON.stringify(manifest.dataBindings?.['map-turbidity'])).toContain('sensor measurement');
  expect(JSON.stringify(manifest.screens.map)).not.toContain('urban-water-map');
  expect(JSON.stringify(manifest.screens['site-detail'])).toContain('urban-water-map');
});

test('Urban Water Monitor retains provenance and does not pass modelled context off as verified evidence', () => {
  const manifest = urbanWaterMonitor();
  const results = manifest.screens.results?.root.children ?? [];
  const modelled = results.find(({ id }) => id === 'results-modelled');
  const capture = manifest.screens['field-capture']?.root.children ?? [];

  expect(JSON.stringify(modelled)).toContain('not a verified pollution measurement');
  expect(JSON.stringify(capture)).toContain('field observation');
  expect(JSON.stringify(capture)).toContain('sensor or laboratory measurement');
  expect(JSON.stringify(capture)).toContain('becomes a laboratory result only');
  expect(results.map(({ props }) => props?.description).join(' ')).toContain('laboratory result');
  expect(results.map(({ props }) => props?.description).join(' ')).toContain('sensor measurement');
});

test('Urban Water Monitor labels static claims, event dates and unsaved capture truthfully', () => {
  const manifest = urbanWaterMonitor();
  const dashboard = JSON.stringify(manifest.screens.dashboard);
  const events = JSON.stringify(manifest.screens.events);
  const eventDetail = JSON.stringify(manifest.screens['event-detail']);
  const capture = JSON.stringify(manifest.screens['field-capture']);
  const review = JSON.stringify(manifest.screens['capture-review']);
  const completed = JSON.stringify(manifest.screens['capture-confirmed']);

  expect(dashboard).toContain('No live water-quality assessment is calculated');
  expect(dashboard).toContain('Not calculated from demo records');
  expect(dashboard).not.toContain('96%');

  expect(events).toContain('NOV 07, 2026');
  expect(events).toContain('NOV 14, 2026');
  expect(events).toContain('NOV 21, 2026');
  expect(eventDetail).toContain('November 7, 2026');

  expect(capture).toContain('never submits or saves a report');
  expect(review).toContain('does not save or transmit a report');
  expect(completed).toContain('nothing saved');
  expect(completed).toContain('No data was stored or transmitted');
});

test('Urban Water Monitor binds each primary demo journey to a valid route', () => {
  const manifest = urbanWaterMonitor();
  const serializedBindings = JSON.stringify(manifest.dataBindings);
  for (const route of [
    '/map',
    '/capture',
    '/campaigns',
    '/results',
    '/events',
    '/capture/confirmed',
  ]) {
    expect(serializedBindings).toContain(`"value":"${route}"`);
  }

  expect(manifest.dataBindings?.['capture-confirm']).toMatchObject({
    componentType: 'Button',
    events: { press: [{ target: { input: { route: { value: '/capture/confirmed' } } } }] },
  });
  expect(
    createNavigatorPlan(manifest.navigator, {
      platform: 'web',
      responsiveSize: 'expanded',
      expoRouterVersion: '57.0.18',
    }).diagnostics.filter(({ severity }) => severity === 'error'),
  ).toEqual([]);
});

test('Urban Water Monitor creates a portable artifact with its map asset', () => {
  const artifact = createTemplateArtifact({ category: TEMPLATE_CATEGORY, slug: TEMPLATE_SLUG });

  expect(artifact.assets).toHaveLength(1);
  expect(artifact.assets[0]).toMatchObject({
    mediaId: 'urban-water-map',
    targetPath: 'assets/images/urban-water-map.png',
    contentType: 'image/png',
  });
  expect(existsSync(artifact.assets[0]?.sourcePath ?? '')).toBe(true);
});
