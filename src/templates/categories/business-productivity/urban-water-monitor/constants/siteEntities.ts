import createUwmEntity from '../utils/createUwmEntity.js';

/** Receiving waters, catchments, infrastructure, monitoring locations and paired BGI monitoring. */
export const SITE_ENTITIES = [
  createUwmEntity({
    resource: 'receiving_water',
    table: 'receiving_waters',
    required: { name: 'text', kind: 'text' },
    optional: { source_id: 'text' },
    choices: { kind: ['river', 'stream', 'lake', 'groundwater', 'other'] },
    updatable: ['name', 'source_id'],
  }),
  createUwmEntity({
    resource: 'catchment',
    table: 'catchments',
    required: { name: 'text' },
    optional: { source_id: 'text', receiving_water_id: 'uuid', geometry: 'json' },
    references: { receiving_water_id: 'uwm_receiving_waters' },
    updatable: ['name', 'source_id', 'receiving_water_id', 'geometry'],
  }),
  createUwmEntity({
    resource: 'infrastructure',
    table: 'infrastructure',
    required: { name: 'text', kind: 'text' },
    optional: { source_id: 'text', catchment_id: 'uuid', receiving_water_id: 'uuid' },
    choices: {
      kind: [
        'drain',
        'sewer',
        'combined_sewer_overflow',
        'outfall',
        'retention',
        'treatment',
        'blue_green',
        'other',
      ],
    },
    references: {
      catchment_id: 'uwm_catchments',
      receiving_water_id: 'uwm_receiving_waters',
    },
    updatable: ['name', 'source_id', 'catchment_id', 'receiving_water_id'],
  }),
  createUwmEntity({
    resource: 'location',
    table: 'locations',
    required: { name: 'text', kind: 'text' },
    optional: {
      source_id: 'text',
      catchment_id: 'uuid',
      infrastructure_id: 'uuid',
      receiving_water_id: 'uuid',
      latitude: 'number',
      longitude: 'number',
    },
    choices: {
      kind: ['sampling_point', 'sensor_station', 'inflow', 'outflow', 'receiving_water', 'other'],
    },
    references: {
      catchment_id: 'uwm_catchments',
      infrastructure_id: 'uwm_infrastructure',
      receiving_water_id: 'uwm_receiving_waters',
    },
    updatable: [
      'name',
      'source_id',
      'catchment_id',
      'infrastructure_id',
      'receiving_water_id',
      'latitude',
      'longitude',
    ],
  }),
  createUwmEntity({
    resource: 'bgi_pair',
    table: 'bgi_pairs',
    required: {
      infrastructure_id: 'uuid',
      inflow_location_id: 'uuid',
      outflow_location_id: 'uuid',
    },
    optional: {
      event_id: 'uuid',
      inflow_sample_id: 'uuid',
      outflow_sample_id: 'uuid',
      inflow_observation_id: 'uuid',
      outflow_observation_id: 'uuid',
      pairing_method: 'text',
    },
    references: {
      infrastructure_id: 'uwm_infrastructure',
      inflow_location_id: 'uwm_locations',
      outflow_location_id: 'uwm_locations',
      event_id: 'uwm_events',
      inflow_sample_id: 'uwm_samples',
      outflow_sample_id: 'uwm_samples',
      inflow_observation_id: 'uwm_environmental_observations',
      outflow_observation_id: 'uwm_environmental_observations',
    },
    updatable: [
      'inflow_sample_id',
      'outflow_sample_id',
      'inflow_observation_id',
      'outflow_observation_id',
      'pairing_method',
    ],
  }),
] as const;
