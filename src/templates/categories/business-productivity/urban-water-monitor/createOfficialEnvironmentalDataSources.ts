import type { ApiDefinitionRegistry } from '@ankhorage/contracts/data';
import {
  createBafuHydrologyApi,
  createBafuNawaTrendApi,
  createDatalakesApi,
  createGeoAdminRestApi,
  createGeoAdminWmsApi,
  createMeteoSwissStacApi,
  createOpenDataSwissCkanApi,
  createZurichHydrometricStationsApi,
} from '@ankhorage/data-sources';

/** A callable provider operation and the UWM record class it may contribute to. */
export interface UrbanWaterMonitorEnvironmentalBinding {
  readonly capability: `api.${string}.${string}`;
  readonly evidenceClass: 'measured' | 'modelled' | 'source-metadata';
  readonly freshness: 'provider-reported' | 'unavailable';
  readonly targetOperation: `api.urban-water-monitor.${string}.create`;
}

/** The released official-source configuration, deliberately separate from the shared app manifest. */
export interface UrbanWaterMonitorOfficialEnvironmentalDataSources {
  readonly apis: ApiDefinitionRegistry;
  readonly bindings: Readonly<Record<string, UrbanWaterMonitorEnvironmentalBinding>>;
}

/***
 * Compose the released official environmental-source descriptors and their explicit UWM targets.
 *
 * The returned bindings are composition inputs, not live reads or a persistence pipeline. A host
 * executes the declared capability, keeps the provider result and its attribution intact, resolves
 * the internal source-dataset association, and only then invokes the target create operation.
 */
export function createUrbanWaterMonitorOfficialEnvironmentalDataSources(): UrbanWaterMonitorOfficialEnvironmentalDataSources {
  const bafuHydrology = createBafuHydrologyApi();
  const nawaTrend = createBafuNawaTrendApi();
  const meteoSwiss = createMeteoSwissStacApi();
  const geoAdminRest = createGeoAdminRestApi();
  const geoAdminWms = createGeoAdminWmsApi();
  const zurichHydrometricStations = createZurichHydrometricStationsApi();
  const openDataSwiss = createOpenDataSwissCkanApi();
  const datalakes = createDatalakesApi();

  return {
    apis: {
      [bafuHydrology.id]: bafuHydrology,
      [nawaTrend.id]: nawaTrend,
      [meteoSwiss.id]: meteoSwiss,
      [geoAdminRest.id]: geoAdminRest,
      [geoAdminWms.id]: geoAdminWms,
      [zurichHydrometricStations.id]: zurichHydrometricStations,
      [openDataSwiss.id]: openDataSwiss,
      [datalakes.id]: datalakes,
    },
    bindings: {
      'bafu-hydrology-stations': binding(
        'bafu-hydrology.graphql.stations',
        'source-metadata',
        'source_dataset',
      ),
      'bafu-hydrology-live': binding(
        'bafu-hydrology.graphql.live',
        'measured',
        'environmental_observation',
      ),
      'bafu-hydrology-history': binding(
        'bafu-hydrology.graphql.data_10min_mean',
        'measured',
        'environmental_observation',
      ),
      'bafu-nawa-trend-measurements': binding(
        'bafu-nawa-trend.graphql.measurements.list',
        'measured',
        'environmental_observation',
      ),
      'bafu-nawa-trend-stations': binding(
        'bafu-nawa-trend.graphql.stations.list',
        'source-metadata',
        'source_dataset',
      ),
      'bafu-nawa-trend-parameters': binding(
        'bafu-nawa-trend.graphql.parameters.list',
        'source-metadata',
        'source_dataset',
      ),
      'meteoswiss-smn': binding(
        'meteoswiss-stac.smn-station.get',
        'measured',
        'environmental_observation',
      ),
      'meteoswiss-radar': binding(
        'meteoswiss-stac.radar-day.get',
        'measured',
        'environmental_observation',
      ),
      'geo-admin-features': binding(
        'geo-admin-rest.feature.get',
        'source-metadata',
        'source_dataset',
      ),
      'geo-admin-map-context': binding(
        'geo-admin-wms.wms.map.get',
        'source-metadata',
        'source_dataset',
      ),
      'zurich-hydrometric-stations': binding(
        'zurich-hydrometric-stations.stations.station.list',
        'source-metadata',
        'source_dataset',
      ),
      'opendata-swiss-catalogue': binding(
        'opendata-swiss.package-search.package.search',
        'source-metadata',
        'source_dataset',
      ),
      'datalakes-observations': binding(
        'datalakes.download.file.download',
        'measured',
        'environmental_observation',
      ),
      'datalakes-models': binding('datalakes.download.file.download', 'modelled', 'model_estimate'),
    },
  };
}

/*** Name a released external operation and the only compatible internal UWM create capability. */
function binding(
  operation: `${string}.${string}.${string}`,
  evidenceClass: UrbanWaterMonitorEnvironmentalBinding['evidenceClass'],
  target: 'environmental_observation' | 'model_estimate' | 'source_dataset',
): UrbanWaterMonitorEnvironmentalBinding {
  return {
    capability: `api.${operation}`,
    evidenceClass,
    freshness: evidenceClass === 'source-metadata' ? 'unavailable' : 'provider-reported',
    targetOperation: `api.urban-water-monitor.${target}.create`,
  };
}
