import { expect, test } from 'bun:test';

import type { UiNode } from '@ankhorage/contracts';
import {
  composeRuntimeCapabilityExecutor,
  createRuntimeMemoryStateAdapter,
  dispatchRuntimeComponentEvent,
  resolveRuntimeBindings,
} from '@ankhorage/runtime';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';

import { resolveTemplate } from '../src/index';

function urbanWaterMonitor() {
  return resolveTemplate('business_productivity', 'urban-water-monitor').createAppManifest();
}

interface MarkerRecord {
  readonly appearance: {
    readonly imageUri: { readonly mediaId: string };
    readonly selectedImageUri: { readonly mediaId: string };
  };
  readonly id: string;
  readonly latitude: number;
  readonly longitude: number;
}

function screenNodes(screenId: string): UiNode[] {
  return Object.values(urbanWaterMonitor().screens)
    .filter(({ id }) => id === screenId)
    .flatMap((screen) => flatten(screen.root));
}

function mapNode() {
  return screenNodes('map').find(({ id }) => id === 'map-view');
}

function mapMarkers(): readonly MarkerRecord[] {
  return mapNode()?.props?.markers as readonly MarkerRecord[];
}

/*** Run Map bindings through the published Runtime dispatcher and resolver. */
function createMapHarness() {
  const manifest = urbanWaterMonitor();
  const { dataBindings = {} } = manifest;
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const routes: unknown[] = [];
  const fire = (id: string, type: string, payload: Record<string, unknown> = {}) =>
    dispatchRuntimeComponentEvent({
      dataBindings,
      stateAdapter,
      node: { id, type: 'View' },
      eventName: type.slice(type.indexOf('.') + 1),
      event: { type, sourceNodeId: id, payload },
      executeCapability: composeRuntimeCapabilityExecutor({
        stateAdapter,
        capabilityExecutor: (request) => {
          if (request.capability !== 'navigator.navigate') {
            return Promise.resolve({ ok: false, diagnostics: [] });
          }
          routes.push((request.input as { route: string }).route);
          return Promise.resolve({ ok: true, data: null });
        },
      }),
    });
  const props = (id: string) =>
    resolveRuntimeBindings({
      dataBindings,
      stateAdapter,
      node: screenNodes('map').find((node) => node.id === id) ?? { id, type: 'View' },
      props: {},
    }).props;
  const markerIds = () =>
    (props('map-view').markers as readonly MarkerRecord[]).map(({ id }) => id);
  return { fire, props, markerIds, routes };
}

test('Urban Water Monitor renders an interactive released Map with registered marker artwork', () => {
  const manifest = urbanWaterMonitor();
  const markers = mapMarkers();
  const declared = Object.keys(ZORA_COMPONENT_META.Map?.props ?? {});
  const assets = new Map(Object.entries(manifest.media?.assets ?? {}));

  expect(mapNode()).toMatchObject({
    type: 'Map',
    props: { height: 520, selectedMarkerId: 'riverside-park', showSelectedSummary: false },
  });
  expect(Object.keys(mapNode()?.props ?? {}).filter((name) => !declared.includes(name))).toEqual(
    [],
  );
  expect(markers).toHaveLength(15);
  for (const { appearance } of markers) {
    for (const { mediaId } of [appearance.imageUri, appearance.selectedImageUri]) {
      expect(assets.get(mediaId)?.contentType).toBe('image/png');
    }
    expect(appearance.selectedImageUri.mediaId).toBe(`${appearance.imageUri.mediaId}-selected`);
  }
  expect(new Set(markers.map(({ appearance }) => appearance.imageUri.mediaId))).toEqual(
    new Set(['drop', 'good', 'warning', 'neutral'].map((name) => `uwm-marker-${name}`)),
  );
  expect(JSON.stringify(manifest)).not.toContain('@ankhorage/maps');
  expect(JSON.stringify(manifest)).not.toContain('urban-water-map');
});

test('Urban Water Monitor combines local search with the Monitoring, Issues and Projects filters', async () => {
  const { fire, props, markerIds } = createMapHarness();
  const search = (value: string) => fire('map-search', 'searchInput.valueChange', { value });
  const filter = (value: string) => fire('map-filters', 'chipGroup.valueChange', { value });

  expect(markerIds()).toHaveLength(15);
  await filter('monitoring');
  expect(markerIds()).toHaveLength(12);
  await filter('issues');
  expect(markerIds()).toEqual(['stormwater-outfall', 'litter-hotspot']);
  await filter('projects');
  expect(markerIds()).toEqual(['wetland-restoration']);
  await filter('all');
  await search('  Maple ');
  expect(markerIds()).toEqual(['maplewood-creek', 'stormwater-outfall']);
  await filter('issues');
  expect(markerIds()).toEqual(['stormwater-outfall']);
  expect(props('map-empty').when).toBe(false);
  await search('nothing here');
  expect(markerIds()).toEqual([]);
  expect(props('map-empty').when).toBe(true);
  await fire('map-search', 'searchInput.clear');
  expect(markerIds()).toHaveLength(2);
});

test('Urban Water Monitor routes every selected marker to its own evidence', async () => {
  const manifest = urbanWaterMonitor();
  const { fire, props, routes } = createMapHarness();
  const paths = new Set(allRoutes(manifest.navigator.routes).map((route) => route.path));

  for (const { id } of mapMarkers()) {
    await fire('map-view', 'map.markerPress', { id });
    expect(props('map-view').selectedMarkerId).toBe(id);
    await fire('map-site-card', 'card.press');
    expect(routes.at(-1)).toBe(`/map/${id}`);
    expect(paths.has(`/map/${id}`)).toBe(true);
  }
});

test('Urban Water Monitor shows readings with provenance only where they exist', async () => {
  const { fire, props } = createMapHarness();
  const value = (key: string) => props(`map-${key}-value`).text;

  expect([value('ph'), value('turbidity'), value('nitrate')]).toEqual(['7.1', '2.4', '1.2']);
  expect(props('map-nitrate-provenance').text).toBe('Laboratory');
  await fire('map-view', 'map.markerPress', { id: 'canal-lock' });
  expect(value('nitrate')).toBe('–');
  expect(props('map-nitrate-provenance').text).toBe('No measurement');
  await fire('map-view', 'map.markerPress', { id: 'litter-hotspot' });
  expect([value('ph'), value('turbidity'), value('nitrate')]).toEqual(['–', '–', '–']);
  expect(props('map-site-note-text').text).toContain('not a verified measurement');
});

test('Urban Water Monitor recenters on the selected site only when asked', async () => {
  const { fire, props } = createMapHarness();

  await fire('map-view', 'map.markerPress', { id: 'north-weir' });
  expect(props('map-view').cameraTarget).toBeUndefined();
  await fire('map-recenter', 'button.press');
  expect(props('map-view').cameraTarget).toEqual({
    requestId: '1',
    center: { latitude: 47.3858, longitude: 8.5401 },
    zoom: 14,
  });
  await fire('map-recenter', 'button.press');
  expect(props('map-view').cameraTarget).toMatchObject({ requestId: '2' });
});

test('Urban Water Monitor shows each site on the canonical Map and keeps its report context', async () => {
  const { fire, routes } = createMapHarness();

  for (const marker of mapMarkers()) {
    const screenId = marker.id === 'riverside-park' ? 'site-detail' : `site-detail-${marker.id}`;
    const map = screenNodes(screenId).find((node) => node.type === 'Map');
    expect(map?.props?.markers).toEqual([marker]);
    expect(map?.props?.selectedMarkerId).toBe(marker.id);
  }
  await fire('site-detail-north-weir-capture', 'button.press');
  await fire('site-detail-north-weir-results', 'button.press');
  expect(routes).toEqual(['/capture', '/results']);
});

test('Urban Water Monitor derives every dashboard figure from its demo sites', () => {
  const nodes = new Map(screenNodes('dashboard').map((node) => [node.id, node]));

  const count = (marker: (record: MarkerRecord) => boolean) => mapMarkers().filter(marker).length;

  expect(nodes.get('dashboard-score')).toMatchObject({
    type: 'ProgressRing',
    props: { value: 78, centerValue: '78', gradient: { colors: ['primary', 'success'] } },
  });
  expect(nodes.get('dashboard-sites-value')?.props?.text).toBe('12');
  expect(nodes.get('dashboard-issues-value')?.props?.text).toBe(
    String(count(({ id }) => ['litter-hotspot', 'stormwater-outfall'].includes(id))),
  );
  expect(nodes.get('dashboard-standards-value')?.props?.text).toBe('96%');
  expect(nodes.get('dashboard-score-basis')?.props?.text).toContain('demo data');
});

test('Urban Water Monitor shares event and campaign selections with the community context', () => {
  const bindings = urbanWaterMonitor().dataBindings;

  expect(JSON.stringify(bindings?.['events-riverside'])).toContain('urbanWater.uwmContext.eventId');
  expect(JSON.stringify(bindings?.['campaign-cleaner-rivers'])).toContain(
    'urbanWater.uwmContext.campaignId',
  );
});

function flatten(node: UiNode): UiNode[] {
  return [node, ...(node.children ?? []).flatMap(flatten)];
}

type Routes = ReturnType<typeof urbanWaterMonitor>['navigator']['routes'];

function allRoutes(routes: Routes): Routes {
  return routes.flatMap((route) => [route, ...allRoutes(route.navigator?.routes ?? [])]);
}
