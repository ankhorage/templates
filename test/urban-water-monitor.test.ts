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

test('Urban Water Monitor composes community and scientific screens with five primary destinations', () => {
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
  ).toEqual(['dashboard', 'map', 'capture', 'data', 'more']);
  const hiddenRouteNames = primaryRoutes
    .filter((route) => route.showInPrimaryNavigation === false)
    .map((route) => route.name);
  expect(hiddenRouteNames).toEqual(['events', 'campaigns', 'results']);
  expect(validateTemplateManifest(manifest, 'release')).toMatchObject({
    status: 'ready',
    diagnostics: [],
  });
  for (const screenId of [
    'data-sources',
    'monitoring-events',
    'catchment-infrastructure',
    'uwm-science-planner',
    'lab-results',
  ]) {
    expect(Object.hasOwn(manifest.screens, screenId)).toBe(true);
  }
  expect(manifest.infra.apis).toMatchObject({
    'urban-water-monitor': { basePath: '/api/urban-water-monitor' },
    'bafu-hydrology': {},
    datalakes: {},
  });
  expect(manifest.dataSources).toHaveProperty('urban-water-monitor-db');
});

test('Urban Water Monitor retains provenance and does not pass modelled context off as verified evidence', () => {
  const manifest = urbanWaterMonitor();
  const results = JSON.stringify(manifest.screens.results);
  const capture = JSON.stringify([
    manifest.screens['field-capture'],
    manifest.dataBindings?.['capture-trust'],
  ]);

  expect(results).toContain('not a verified pollution measurement');
  expect(JSON.stringify(manifest.dataBindings?.['results-observation'])).toContain(
    'context.observation',
  );
  expect(results).toContain('Configured observations');
  expect(capture).toContain('not a sensor or laboratory measurement');
  expect(capture).toContain('becomes a laboratory result only');
});

test('Urban Water Monitor does not fabricate live assessment or registration and describes persisted reports truthfully', () => {
  const manifest = urbanWaterMonitor();
  const dashboard = JSON.stringify(manifest.screens.dashboard);

  expect(dashboard).toContain('No live water-quality assessment is calculated');
  expect(dashboard).toContain('not a compliance statement');
  expect(JSON.stringify(manifest.screens['event-detail'])).toContain(
    'No registration is offered or sent',
  );
  expect(JSON.stringify(manifest.screens['capture-review'])).toContain(
    'links every privately stored evidence file to its confirmed report id',
  );
  expect(JSON.stringify(manifest.screens['capture-confirmed'])).toContain(
    'service accepted this draft report',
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

test('Urban Water Monitor distinguishes loading, empty and error Results states without demo values', () => {
  const badge = urbanWaterMonitor().dataBindings?.['results-status-badge']?.props;

  expect(badge?.children).toMatchObject({
    loading: { state: 'loading', value: { value: 'Loading' } },
    empty: { state: 'empty', value: { value: 'No data' } },
    error: { state: 'error', value: { value: 'Unavailable' } },
  });
  expect(JSON.stringify(badge?.children?.value)).toContain('uwmResults.observations');
});

test('Urban Water Monitor uploads selected evidence privately and links every returned reference to the confirmed report', () => {
  const manifest = urbanWaterMonitor();
  const nodes = Object.values(manifest.screens)
    .filter(({ id }) => id === 'field-capture')
    .flatMap((screen) => flatten(screen.root));

  expect(
    manifest.dataBindings?.['capture-add-photo']?.events?.uploadRequest?.[1]?.target,
  ).toMatchObject({
    capability: 'api.urban-water-monitor.projects.uwm.files.upload',
    result: 'capture-evidence',
    input: { body: { capability: 'uploader.uploadRequest', path: 'payload.asset' } },
  });
  expect(nodes.find(({ id }) => id === 'capture-photos')?.repeat).toMatchObject({
    itemAlias: 'photo',
    keyPath: 'uri',
  });
  const confirm = manifest.dataBindings?.['capture-confirm']?.events?.press ?? [];
  expect(confirm[2]?.target).toMatchObject({
    result: 'capture-evidence-links',
    item: {
      capability: 'api.urban-water-monitor.media.create',
      input: {
        body: {
          fields: {
            subject_collection: { kind: 'literal', value: 'uwm_reports' },
            subject_id: {
              kind: 'fallback',
              value: { capability: 'state.urbanWater', path: 'capture.reportId' },
            },
            uri: { capability: 'runtime.repeat.item', path: 'uri' },
            checksum: { capability: 'runtime.repeat.item', path: 'checksum' },
            media_type: { capability: 'runtime.repeat.item', path: 'media_type' },
          },
        },
      },
    },
  });
  expect(JSON.stringify(manifest.screens['capture-confirmed'])).toContain('Reconcile unconfirmed');
});

test('Urban Water Monitor requires a valid draft and persists it only after the report operation succeeds', () => {
  const manifest = urbanWaterMonitor();
  const review = manifest.dataBindings?.['capture-review']?.events?.press;
  const confirm = manifest.dataBindings?.['capture-confirm']?.events?.press ?? [];

  expect(review?.[1]?.when).toMatchObject({ operator: 'eq', value: { value: 'ok' } });
  expect(confirm[0]).toMatchObject({
    when: { operator: 'eq' },
    target: {
      capability: 'api.urban-water-monitor.report.create',
      result: 'capture-report',
      input: {
        body: {
          fields: {
            audience_role: { value: 'citizen_scientist' },
            status: { value: 'draft' },
          },
        },
      },
    },
  });
  expect(confirm[1]?.when).toMatchObject({ operator: 'exists' });
  expect(confirm.at(-1)?.target).toMatchObject({
    input: { route: { value: '/capture/confirmed' } },
  });
  expect(manifest.screens['profile-reports-page']?.dataLoaders).toMatchObject([
    { capability: 'api.urban-water-monitor.report.list', result: 'uwmProfile.reports' },
  ]);
});

test('Urban Water Monitor exposes the composed professional workflows from community navigation', () => {
  const destinations: readonly (readonly [string, string])[] = [
    ['profile-data', '/data'],
    ['profile-monitoring', '/monitoring'],
    ['profile-catchments', '/catchments'],
    ['profile-science', '/science'],
  ];
  for (const [nodeId, route] of destinations) {
    expect(pressTarget(nodeId)).toMatchObject({
      capability: 'navigator.navigate',
      input: { route: { value: route } },
    });
  }
});

test('Urban Water Monitor loads its community surfaces from declared records and shares location selection', () => {
  const manifest = urbanWaterMonitor();

  expect(screenLoaderCapabilities(manifest, 'dashboard')).toEqual([
    'api.urban-water-monitor.location.list',
    'api.urban-water-monitor.environmental_observation.list',
    'api.urban-water-monitor.event.list',
    'api.urban-water-monitor.campaign.list',
  ]);
  expect(screenLoaderCapabilities(manifest, 'map')).toEqual([
    'api.urban-water-monitor.location.list',
  ]);
  expect(screenLoaderCapabilities(manifest, 'results')).toEqual([
    'api.urban-water-monitor.location.list',
    'api.urban-water-monitor.environmental_observation.list',
  ]);
  expect(manifest.dataBindings?.['map-view']?.events?.markerPress).toMatchObject([
    { target: { input: { path: { value: 'urbanWater.map.selectedSiteId' } } } },
    { target: { input: { path: { value: 'urbanWater.uwmContext.locationId' } } } },
  ]);
  expect(manifest.dataBindings?.['results-site-select']?.events?.valueChange).toMatchObject([
    { target: { input: { path: { value: 'urbanWater.results.site' } } } },
    { target: { input: { path: { value: 'urbanWater.uwmContext.locationId' } } } },
  ]);
  const capabilities = manifest.requires?.capabilities ?? [];
  expect(capabilities.map(({ capability }) => capability).join()).toBe(
    'projects.uwm.events.candidates,projects.uwm.events.evidence,projects.uwm.files.download,projects.uwm.files.upload,projects.uwm.lab.import,projects.uwm.measurements.compare,projects.uwm.science.export',
  );
  expect(
    capabilities.every(({ provider }) => provider?.packageName === '@ankhorage/projects'),
  ).toBe(true);
  expect(manifest.infra.environments.local.objectStorage).toEqual({
    provider: 'supabase',
    buckets: { media: true, 'uwm-report-evidence': true },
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

function pressTarget(nodeId: string) {
  const binding = Object.values(urbanWaterMonitor().dataBindings ?? {}).find(
    ({ componentId }) => componentId === nodeId,
  );
  return binding?.events?.press?.[0]?.target;
}

function screenLoaderCapabilities(
  manifest: ReturnType<typeof urbanWaterMonitor>,
  screenId: string,
): readonly string[] {
  return (
    Object.values(manifest.screens)
      .find(({ id }) => id === screenId)
      ?.dataLoaders?.map(({ capability }) => capability) ?? []
  );
}

type Routes = ReturnType<typeof urbanWaterMonitor>['navigator']['routes'];

function allRoutes(routes: Routes): Routes {
  return routes.flatMap((route) => [route, ...allRoutes(route.navigator?.routes ?? [])]);
}
