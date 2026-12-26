import { expect, test } from 'bun:test';

import type { UiNode } from '@ankhorage/contracts';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';

import { createCatchmentInfrastructureFeature } from '../src/templates/categories/business-productivity/urban-water-monitor/features/createCatchmentInfrastructureFeature.js';

const feature = createCatchmentInfrastructureFeature();

function flatten(node: UiNode): readonly UiNode[] {
  return [node, ...(node.children ?? []).flatMap((child) => flatten(child))];
}

test('catchment feature exports isolated screens, bindings and routes for later UWM composition', () => {
  expect(Object.keys(feature.screens)).toEqual([
    'catchment-infrastructure',
    'catchment-infrastructure-detail',
  ]);
  expect(feature.routes).toEqual([
    {
      name: 'catchments',
      path: '/catchments',
      screenId: 'catchment-infrastructure',
    },
    {
      name: 'catchment-infrastructure-detail',
      path: '/catchments/meadow',
      screenId: 'catchment-infrastructure-detail',
    },
  ]);
});

test('catchment feature uses only published Map and LineChart props and binds marker selection', () => {
  const nodes = Object.values(feature.screens).flatMap(({ root }) => flatten(root));
  const map = nodes.find(({ id }) => id === 'catchment-map');
  const chart = nodes.find(({ id }) => id === 'catchment-alignment-chart');
  const mapProps = Object.keys(map?.props ?? {});
  const chartProps = Object.keys(chart?.props ?? {});

  expect(map).toMatchObject({ type: 'Map', props: { showSelectedSummary: false } });
  expect(
    mapProps.filter((name) => !Object.hasOwn(ZORA_COMPONENT_META.Map?.props ?? {}, name)),
  ).toEqual([]);
  expect(
    chartProps.filter((name) => !Object.hasOwn(ZORA_COMPONENT_META.LineChart?.props ?? {}, name)),
  ).toEqual([]);
  expect(feature.bindings['catchment-map']).toMatchObject({
    events: {
      markerPress: [
        {
          target: {
            capability: 'state.set',
            input: { value: { capability: 'map.markerPress', path: 'payload.id' } },
          },
        },
      ],
    },
    props: { cameraTarget: {}, selectedMarkerId: {} },
  });
});

test('catchment feature does not calculate removal from infiltration or incomplete paired evidence', () => {
  const serialized = JSON.stringify(feature);

  expect(serialized).toContain('valid units, flow basis and overlapping time coverage');
  expect(serialized).toContain('Not calculated until the required alignment is recorded');
  expect(serialized).toContain('must not be presented as pollutant removal');
  expect(serialized).toContain('not a concentration, load, removal or efficacy result');
});

// Test-only shapes; the feature itself ships no geometry.
const RING = [
  { latitude: 1, longitude: 1 },
  { latitude: 1, longitude: 2 },
  { latitude: 2, longitude: 2 },
  { latitude: 1, longitude: 1 },
];

test('catchment feature ships no geometry of its own and states that none is available', () => {
  expect(findNode(feature, 'catchment-map')?.props).toMatchObject({ polygons: [], polylines: [] });
  expect(findNode(feature, 'catchment-geometry-status')?.props?.title).toBe(
    'No geometry available',
  );
  expect(findNode(feature, 'catchment-alignment-chart')?.props?.data).toEqual([]);
});

test('catchment feature draws supplied areas and paths and keeps modelled geometry distinct', () => {
  const composed = createCatchmentInfrastructureFeature([
    {
      id: 'area',
      name: 'Area',
      role: 'catchment',
      shape: 'area',
      evidence: 'recorded',
      coordinates: RING,
    },
    {
      id: 'path',
      name: 'Path',
      role: 'drainage',
      shape: 'line',
      evidence: 'modelled',
      coordinates: RING.slice(0, 2),
    },
  ]);
  const map = findNode(composed, 'catchment-map');

  expect(map?.props?.polygons).toEqual([
    {
      id: 'area',
      coordinates: RING,
      fill: { color: { alpha: 0.18, color: 'primary', step: 500 } },
      line: { color: { alpha: 0.9, color: 'primary', step: 700 }, width: 2 },
    },
  ]);
  expect(map?.props?.polylines).toEqual([
    {
      id: 'path',
      coordinates: RING.slice(0, 2),
      line: { color: { alpha: 0.9, color: 'warning', step: 700 }, width: 4 },
    },
  ]);
  expect(map?.props).toMatchObject({
    selectedMarkerId: 'meadow-bgi-inflow',
    camera: findNode(feature, 'catchment-map')?.props?.camera,
    markers: findNode(feature, 'catchment-map')?.props?.markers,
  });
  expect(composed.bindings).toEqual(feature.bindings);
  expect(JSON.stringify(findNode(composed, 'catchment-geometry-status'))).toContain(
    'Drainage path · Modelled estimate, not a measurement',
  );
});

function findNode(
  source: ReturnType<typeof createCatchmentInfrastructureFeature>,
  nodeId: string,
): UiNode | undefined {
  return Object.values(source.screens)
    .flatMap(({ root }) => flatten(root))
    .find(({ id }) => id === nodeId);
}
