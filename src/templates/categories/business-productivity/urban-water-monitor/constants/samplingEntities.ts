import createUwmEntity from '../utils/createUwmEntity.js';

const TASK_STATUSES_WITHOUT_REASON = ['planned', 'assigned', 'in_progress', 'completed'];
const TASK_STATUSES_WITH_REASON = ['no_sample', 'cancelled'];

/** Campaigns, sampling tasks, samples, passive samplers and chain of custody. */
export const SAMPLING_ENTITIES = [
  createUwmEntity({
    resource: 'campaign',
    table: 'campaigns',
    required: { name: 'text', status: 'text' },
    optional: { objective: 'text', starts_at: 'datetime', ends_at: 'datetime' },
    defaults: { status: 'planned' },
    choices: { status: ['planned', 'active', 'completed', 'cancelled'] },
    updatable: ['name', 'status', 'objective', 'starts_at', 'ends_at'],
  }),
  createUwmEntity({
    resource: 'sampling_task',
    table: 'sampling_tasks',
    required: { campaign_id: 'uuid', location_id: 'uuid', status: 'text' },
    optional: {
      status_reason: 'text',
      event_id: 'uuid',
      assignee: 'text',
      scheduled_for: 'datetime',
      method: 'text',
      sampling_method_id: 'uuid',
      trigger_condition: 'text',
    },
    defaults: { status: 'planned' },
    choices: {
      status: [...TASK_STATUSES_WITHOUT_REASON, ...TASK_STATUSES_WITH_REASON],
      method: ['grab', 'composite', 'passive', 'continuous_sensor'],
    },
    references: {
      campaign_id: 'uwm_campaigns',
      location_id: 'uwm_locations',
      event_id: 'uwm_events',
      sampling_method_id: 'uwm_scientific_methods',
    },
    updatable: [
      'status',
      'status_reason',
      'event_id',
      'assignee',
      'scheduled_for',
      'method',
      'sampling_method_id',
      'trigger_condition',
    ],
    variants: [
      { properties: { status: { enum: TASK_STATUSES_WITHOUT_REASON } } },
      {
        required: ['status', 'status_reason'],
        properties: {
          status: { enum: TASK_STATUSES_WITH_REASON },
          status_reason: { type: 'string' },
        },
      },
    ],
  }),
  createUwmEntity({
    resource: 'sample',
    table: 'samples',
    required: {
      qr_code: 'text',
      location_id: 'uuid',
      sample_kind: 'text',
      qc_type: 'text',
      matrix: 'text',
      method: 'text',
      ingested_at: 'datetime',
    },
    optional: {
      source_id: 'text',
      task_id: 'uuid',
      event_id: 'uuid',
      deployment_id: 'uuid',
      duplicate_of_sample_id: 'uuid',
      collected_at: 'datetime',
      interval_start: 'datetime',
      interval_end: 'datetime',
      collected_by: 'text',
      sampling_method_id: 'uuid',
      trigger_condition: 'text',
    },
    unique: ['qr_code'],
    defaults: { qc_type: 'routine' },
    choices: {
      sample_kind: ['grab', 'composite', 'passive'],
      qc_type: ['routine', 'field_blank', 'trip_blank', 'duplicate'],
    },
    references: {
      location_id: 'uwm_locations',
      task_id: 'uwm_sampling_tasks',
      event_id: 'uwm_events',
      deployment_id: 'uwm_passive_sampler_deployments',
      duplicate_of_sample_id: 'uwm_samples',
      sampling_method_id: 'uwm_scientific_methods',
    },
    variants: [
      {
        required: ['sample_kind', 'collected_at'],
        properties: { sample_kind: { const: 'grab' }, collected_at: { type: 'string' } },
      },
      {
        required: ['sample_kind', 'interval_start', 'interval_end'],
        properties: {
          sample_kind: { const: 'composite' },
          interval_start: { type: 'string' },
          interval_end: { type: 'string' },
        },
      },
      {
        required: ['sample_kind', 'deployment_id'],
        properties: { sample_kind: { const: 'passive' }, deployment_id: { type: 'string' } },
      },
    ],
  }),
  createUwmEntity({
    resource: 'deployment',
    table: 'passive_sampler_deployments',
    required: {
      sampler_code: 'text',
      location_id: 'uuid',
      deployed_at: 'datetime',
      method: 'text',
      ingested_at: 'datetime',
    },
    optional: { task_id: 'uuid', deployed_by: 'text', calibration: 'json' },
    references: { location_id: 'uwm_locations', task_id: 'uwm_sampling_tasks' },
  }),
  createUwmEntity({
    resource: 'retrieval',
    table: 'passive_sampler_retrievals',
    required: {
      deployment_id: 'uuid',
      retrieved_at: 'datetime',
      condition: 'text',
      ingested_at: 'datetime',
    },
    optional: { retrieved_by: 'text', notes: 'text', calibration: 'json' },
    unique: ['deployment_id'],
    choices: { condition: ['intact', 'damaged', 'lost'] },
    references: { deployment_id: 'uwm_passive_sampler_deployments' },
  }),
  createUwmEntity({
    resource: 'custody_event',
    table: 'custody_events',
    required: {
      sample_id: 'uuid',
      action: 'text',
      occurred_at: 'datetime',
      recorded_by: 'text',
      ingested_at: 'datetime',
    },
    optional: { scanned_code: 'text', from_party: 'text', to_party: 'text', notes: 'text' },
    choices: {
      action: ['collected', 'handed_over', 'received', 'stored', 'analysis_started', 'disposed'],
    },
    references: { sample_id: 'uwm_samples' },
  }),
  createUwmEntity({
    resource: 'sensor_device',
    table: 'sensor_devices',
    required: { manufacturer: 'text', model: 'text' },
    optional: { serial_number: 'text', description: 'text', provider: 'text', external_id: 'text' },
  }),
  createUwmEntity({
    resource: 'sensor_deployment',
    table: 'sensor_deployments',
    required: { device_id: 'uuid', location_id: 'uuid', deployed_at: 'datetime' },
    optional: { retrieved_at: 'datetime', deployed_by: 'text', description: 'text' },
    references: { device_id: 'uwm_sensor_devices', location_id: 'uwm_locations' },
  }),
  createUwmEntity({
    resource: 'sensor_service',
    table: 'sensor_services',
    required: { deployment_id: 'uuid', kind: 'text', occurred_at: 'datetime', recorded_by: 'text' },
    optional: { method_id: 'uuid', description: 'text', result: 'text' },
    choices: { kind: ['maintenance', 'calibration', 'inspection'] },
    references: { deployment_id: 'uwm_sensor_deployments', method_id: 'uwm_scientific_methods' },
  }),
  createUwmEntity({
    resource: 'sensor_quality_period',
    table: 'sensor_quality_periods',
    required: { deployment_id: 'uuid', status: 'text', starts_at: 'datetime' },
    optional: { ends_at: 'datetime', basis: 'text', description: 'text' },
    choices: { status: ['unreviewed', 'accepted', 'flagged', 'rejected'] },
    references: { deployment_id: 'uwm_sensor_deployments' },
  }),
] as const;
