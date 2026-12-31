import { expect, test } from 'bun:test';

import { resolveTemplate } from '../src/index';

function urbanWaterMonitor() {
  return resolveTemplate('business_productivity', 'urban-water-monitor').createAppManifest();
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
    'projects.uwm.context.read,projects.uwm.sources.retrieve,projects.uwm.sources.record,projects.uwm.nawa-trend.record,projects.uwm.events.candidates,projects.uwm.events.evidence,projects.uwm.files.download,projects.uwm.files.upload,projects.uwm.lab.import,projects.uwm.measurements.compare,projects.uwm.radar.retrieve,projects.uwm.radar.record,projects.uwm.scenarios.calculate,projects.uwm.scenarios.compare,projects.uwm.effects.predict,projects.uwm.effects.compare,projects.uwm.effects.bgi.compare,projects.uwm.scientific-metadata.exchange,projects.uwm.scientific-metadata.import,projects.uwm.science.export',
  );
  expect(
    capabilities.every(({ provider }) => provider?.packageName === '@ankhorage/projects'),
  ).toBe(true);
  expect(manifest.infra.environments.local.objectStorage).toEqual({
    provider: 'supabase',
    buckets: { media: true, 'uwm-report-evidence': true },
  });
});
