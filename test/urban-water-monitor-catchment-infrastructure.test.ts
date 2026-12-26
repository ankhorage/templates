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

test('catchment feature reports the missing geospatial layer boundary without authoring fake Map props', () => {
  const map = feature.screens['catchment-infrastructure']?.root.children?.find(
    ({ id }) => id === 'catchment-map',
  );
  const layerGap = feature.screens['catchment-infrastructure']?.root.children?.find(
    ({ id }) => id === 'catchment-layer-gap',
  );

  expect(Object.hasOwn(ZORA_COMPONENT_META.Map?.props ?? {}, 'layers')).toBe(false);
  expect(map?.props).not.toHaveProperty('layers');
  expect(JSON.stringify(layerGap)).toContain(
    'not catchment polygons, drainage lines or geospatial layers',
  );
});
