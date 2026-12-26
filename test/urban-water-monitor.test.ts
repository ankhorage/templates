import { expect, test } from 'bun:test';
import { existsSync } from 'node:fs';

import type { UiNode } from '@ankhorage/contracts';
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
  expect(
    primaryRoutes
      .filter((route) => route.showInPrimaryNavigation !== false)
      .map((route) => route.name),
  ).toEqual(['dashboard', 'map', 'capture', 'campaigns', 'profile']);
  const hiddenRouteNames = primaryRoutes
    .filter((route) => route.showInPrimaryNavigation === false)
    .map((route) => route.name);
  expect(hiddenRouteNames).toEqual(['events', 'results']);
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
  const results = JSON.stringify(manifest.screens.results);
  const capture = JSON.stringify([
    manifest.screens['field-capture'],
    manifest.dataBindings?.['capture-trust'],
  ]);

  expect(results).toContain('not a verified pollution measurement');
  for (const provenance of ['Field observation', 'Sensor measurement', 'Laboratory result']) {
    expect(results).toContain(provenance);
  }
  expect(results).toContain('Dissolved Oxygen');
  expect(results).toContain('not a live feed');
  expect(capture).toContain('not a sensor or laboratory measurement');
  expect(capture).toContain('becomes a laboratory result only');
});

test('Urban Water Monitor never claims a live assessment, registration or submission', () => {
  const manifest = urbanWaterMonitor();
  const dashboard = JSON.stringify(manifest.screens.dashboard);

  expect(dashboard).toContain('No live water-quality assessment is calculated');
  expect(dashboard).not.toContain('96%');
  expect(JSON.stringify(manifest.screens['event-detail'])).toContain(
    'No registration is offered or sent',
  );
  expect(JSON.stringify(manifest.screens['capture-review'])).toContain('Nothing is sent');
  expect(JSON.stringify(manifest.screens['capture-confirmed'])).toContain(
    'not submitted or transmitted',
  );
});

test('Urban Water Monitor authors only released props and events on every node', () => {
  const manifest = urbanWaterMonitor();
  const nodes = Object.values(manifest.screens).flatMap((screen) => flatten(screen.root));
  const metadata = new Map(Object.entries(ZORA_COMPONENT_META));
  const undeclared = nodes.flatMap((node) => {
    const meta = metadata.get(node.type);
    const binding = manifest.dataBindings?.[node.id];
    const props = [...Object.keys(node.props ?? {}), ...Object.keys(binding?.props ?? {})];
    return [
      ...props.filter(
        (name) =>
          !Object.hasOwn(meta?.props ?? {}, name) &&
          !Object.hasOwn(meta?.bindings?.props ?? {}, name),
      ),
      ...Object.keys(binding?.events ?? {}).filter(
        (name) => !Object.hasOwn(meta?.events ?? {}, name),
      ),
    ].map((name) => `${node.type}.${name} on ${node.id}`);
  });

  expect(undeclared).toEqual([]);
  expect(new Set(nodes.map((node) => node.id)).size).toBe(nodes.length);
  expect(
    Object.keys(manifest.dataBindings ?? {}).filter((id) => !nodes.some((node) => node.id === id)),
  ).toEqual([]);
});

test('Urban Water Monitor gives every button, row, card and icon action a real behavior', () => {
  const manifest = urbanWaterMonitor();
  const actionTypes = new Set(['Button', 'IconButton', 'MediaCard', 'Pressable']);
  const inert = Object.values(manifest.screens)
    .flatMap((screen) => flatten(screen.root))
    .filter((node) => actionTypes.has(node.type))
    .filter((node) => !manifest.dataBindings?.[node.id]?.events?.press);
  const paths = new Set(allRoutes(manifest.navigator.routes).map((route) => route.path));
  const targets = [
    ...JSON.stringify(manifest.dataBindings).matchAll(/"route":\{[^}]*?"value":"([^"]+)"/g),
  ];

  expect(inert.map(({ id }) => id)).toEqual([]);
  expect(targets.length).toBeGreaterThan(0);
  expect(targets.map((match) => match[1]).filter((route) => !paths.has(route))).toEqual([]);
});

test('Urban Water Monitor binds each primary journey to a route the Navigator can plan', () => {
  const manifest = urbanWaterMonitor();
  const serializedBindings = JSON.stringify(manifest.dataBindings);
  for (const route of [
    '/map',
    '/capture',
    '/campaigns',
    '/results',
    '/events',
    '/profile/reports',
  ]) {
    expect(serializedBindings).toContain(`"value":"${route}"`);
  }
  expect(
    createNavigatorPlan(manifest.navigator, {
      platform: 'web',
      responsiveSize: 'expanded',
      expoRouterVersion: '57.0.18',
    }).diagnostics.filter(({ severity }) => severity === 'error'),
  ).toEqual([]);
});

test('Urban Water Monitor filters events and campaigns from local state', () => {
  const manifest = urbanWaterMonitor();
  const bindings = new Map(Object.entries(manifest.dataBindings ?? {}));
  const visibility = (nodeId: string) => JSON.stringify(bindings.get(nodeId)?.props?.when?.value);

  expect(visibility('events-riverside-clean-up')).toContain('events.segment');
  expect(visibility('events-sampling-induction')).toContain('events.segment');
  expect(visibility('campaign-storm-drain-item')).toContain('campaigns.filter');
  for (const route of ['cleaner-rivers', 'storm-drain', 'plastic-free', 'shoreline-survey']) {
    expect(JSON.stringify(manifest.dataBindings)).toContain(`/campaigns/${route}`);
  }
});

test('Urban Water Monitor marks the Results status incomplete when a site lacks a measurement', () => {
  const badge = urbanWaterMonitor().dataBindings?.['results-status-badge']?.props;

  expect(badge?.children?.value).toMatchObject({
    cases: [
      { key: 'riverside-park', value: { value: 'Good' } },
      { key: 'canal-lock', value: { value: 'Incomplete' } },
    ],
  });
  expect(badge?.color?.value).toMatchObject({
    cases: [
      { key: 'riverside-park', value: { value: 'success' } },
      { key: 'canal-lock', value: { value: 'warning' } },
    ],
  });
});

test('Urban Water Monitor appends actually selected photos and repeats them as thumbnails', () => {
  const manifest = urbanWaterMonitor();
  const nodes = Object.values(manifest.screens)
    .filter(({ id }) => id === 'field-capture')
    .flatMap((screen) => flatten(screen.root));

  expect(
    manifest.dataBindings?.['capture-add-photo']?.events?.valueChange?.[0]?.target,
  ).toMatchObject({
    capability: 'state.update',
    input: {
      path: { value: 'urbanWater.capture.photos' },
      update: {
        fields: {
          kind: { value: 'append' },
          value: { capability: 'uploader.valueChange', path: 'payload.value' },
        },
      },
    },
  });
  expect(nodes.find(({ id }) => id === 'capture-photos')?.repeat).toMatchObject({
    itemAlias: 'photo',
    keyPath: 'uri',
  });
});

test('Urban Water Monitor requires a valid draft and queues it only after a successful append', () => {
  const manifest = urbanWaterMonitor();
  const review = manifest.dataBindings?.['capture-review']?.events?.press;
  const confirm = manifest.dataBindings?.['capture-confirm']?.events?.press ?? [];

  expect(review?.[1]?.when).toMatchObject({ operator: 'eq', value: { value: 'ok' } });
  expect(confirm[0]).toMatchObject({
    when: { operator: 'eq' },
    target: { capability: 'state.update', result: 'queued-report' },
  });
  expect(confirm.slice(1).every((action) => action.when?.operator === 'exists')).toBe(true);
  expect(confirm[1]?.target).toMatchObject({
    input: { route: { value: '/capture/confirmed' } },
  });
});

test('Urban Water Monitor creates a portable artifact with every referenced asset', () => {
  const manifest = urbanWaterMonitor();
  const artifact = createTemplateArtifact({ category: TEMPLATE_CATEGORY, slug: TEMPLATE_SLUG });

  expect(artifact.assets.map(({ mediaId }) => mediaId).sort()).toEqual(
    Object.keys(manifest.media?.assets ?? {}).sort(),
  );
  expect(artifact.assets.filter(({ sourcePath }) => !existsSync(sourcePath))).toEqual([]);
});

function flatten(node: UiNode): UiNode[] {
  return [node, ...(node.children ?? []).flatMap(flatten)];
}

type Routes = ReturnType<typeof urbanWaterMonitor>['navigator']['routes'];

function allRoutes(routes: Routes): Routes {
  return routes.flatMap((route) => [route, ...allRoutes(route.navigator?.routes ?? [])]);
}
