import { expect, test } from 'bun:test';

import { createUrbanWaterMonitorOfficialEnvironmentalDataSources } from '../src/index.js';

const configuration = createUrbanWaterMonitorOfficialEnvironmentalDataSources();

test('Urban Water Monitor composes the six official environmental source connectors', () => {
  expect(Object.keys(configuration.apis)).toEqual([
    'bafu-hydrology',
    'bafu-nawa-trend',
    'meteoswiss-stac',
    'geo-admin-rest',
    'geo-admin-wms',
    'zurich-hydrometric-stations',
    'opendata-swiss',
    'datalakes',
  ]);
  expect(JSON.parse(JSON.stringify(configuration))).toEqual(configuration);
});

test('bindings preserve source roles and target only the compatible scientific record class', () => {
  expect(configuration.bindings['bafu-hydrology-live']).toMatchObject({
    capability: 'api.bafu-hydrology.graphql.live',
    evidenceClass: 'measured',
    freshness: 'provider-reported',
    targetOperation: 'api.urban-water-monitor.environmental_observation.create',
  });
  expect(configuration.bindings['datalakes-models']).toMatchObject({
    evidenceClass: 'modelled',
    targetOperation: 'api.urban-water-monitor.model_estimate.create',
  });
  for (const binding of Object.values(configuration.bindings)) {
    expect(binding.capability).not.toContain('api.urban-water-monitor');
    expect(binding.targetOperation).toMatch(/^api\.urban-water-monitor\..+\.create$/);
  }
});

test('catalogue and spatial context remain source metadata instead of fabricated measurements', () => {
  const metadataBindings = [
    configuration.bindings['geo-admin-features'],
    configuration.bindings['geo-admin-map-context'],
    configuration.bindings['opendata-swiss-catalogue'],
    configuration.bindings['zurich-hydrometric-stations'],
  ];
  for (const binding of metadataBindings) {
    expect(binding).toMatchObject({
      evidenceClass: 'source-metadata',
      freshness: 'unavailable',
      targetOperation: 'api.urban-water-monitor.source_dataset.create',
    });
  }
});
