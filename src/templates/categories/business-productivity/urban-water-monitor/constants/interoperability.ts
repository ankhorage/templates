/**
 * Where each normalized field belongs in OGC WaterML 2.0 and OGC SensorThings. This is a mapping
 * for an external converter; the template neither writes WaterML nor serves SensorThings.
 */
export const INTEROPERABILITY_MAPPING = [
  {
    id: 'location_id',
    waterml2: 'om:featureOfInterest (wml2:MonitoringPoint)',
    sensorThings: 'Thing, Location and FeatureOfInterest',
  },
  { id: 'parameter', waterml2: 'om:observedProperty', sensorThings: 'ObservedProperty' },
  {
    id: 'variable_id',
    waterml2: 'om:observedProperty identifier',
    sensorThings: 'ObservedProperty',
  },
  {
    id: 'sensor_deployment_id',
    waterml2: 'om:procedure',
    sensorThings: 'Datastream.Thing and Sensor',
  },
  { id: 'method', waterml2: 'om:procedure', sensorThings: 'Sensor' },
  { id: 'measured_at', waterml2: 'wml2:time', sensorThings: 'Observation.phenomenonTime' },
  {
    id: 'interval_start, interval_end',
    waterml2: 'om:phenomenonTime (gml:TimePeriod)',
    sensorThings: 'Observation.phenomenonTime (interval)',
  },
  { id: 'value', waterml2: 'wml2:value', sensorThings: 'Observation.result' },
  { id: 'unit', waterml2: 'wml2:uom', sensorThings: 'Datastream.unitOfMeasurement' },
  {
    id: 'value_state, qualifier, lod, loq, reporting_limit',
    waterml2: 'wml2:censoredReason and wml2:qualifier',
    sensorThings: 'Observation.parameters',
  },
  { id: 'quality_status', waterml2: 'wml2:quality', sensorThings: 'Observation.resultQuality' },
  {
    id: 'uncertainty, uncertainty_basis',
    waterml2: 'wml2:accuracy and wml2:comment',
    sensorThings: 'Observation.resultQuality',
  },
  {
    id: 'raw_value, reference_basis, source_record_id',
    waterml2: 'wml2:comment',
    sensorThings: 'Observation.parameters',
  },
  {
    id: 'source_dataset_id, license',
    waterml2: 'wml2:Collection metadata',
    sensorThings: 'Datastream.properties',
  },
  {
    id: 'site_identifier, site_context',
    waterml2: 'wml2:MonitoringPoint metadata',
    sensorThings: 'Location.properties',
  },
  {
    id: 'dataset doi, version, project, qa documentation',
    waterml2: 'wml2:Collection metadata',
    sensorThings: 'Datastream.properties',
  },
] as const;
