import createUwmEntity from '../utils/createUwmEntity.js';
import { QUALITY_STATUSES, VALUE_FIELDS, VALUE_STATES, VALUE_VARIANTS } from './values.js';

/** Pollutant registry, laboratory and bioassay results, QA/QC reviews and hypotheses. */
export const ANALYSIS_ENTITIES = [
  createUwmEntity({
    resource: 'pollutant',
    table: 'pollutants',
    required: { name: 'text' },
    optional: {
      cas_number: 'text',
      category: 'text',
      default_unit: 'text',
      aliases: 'text',
      matrices: 'text',
    },
    unique: ['name'],
    updatable: ['name', 'cas_number', 'category', 'default_unit', 'aliases', 'matrices'],
  }),
  createUwmEntity({
    resource: 'reference_value',
    table: 'reference_values',
    required: {
      pollutant_id: 'uuid',
      matrix: 'text',
      jurisdiction: 'text',
      document_title: 'text',
      document_version: 'text',
      applicability: 'text',
    },
    optional: { value: 'number', unit: 'text', document_url: 'text' },
    references: { pollutant_id: 'uwm_pollutants' },
    // A number without its unit is never a usable reference.
    variants: [
      { properties: { value: { type: 'null' } } },
      {
        required: ['value', 'unit'],
        properties: { value: { type: 'number' }, unit: { type: 'string' } },
      },
    ],
  }),
  createUwmEntity({
    resource: 'lab_result',
    table: 'lab_results',
    required: {
      sample_id: 'uuid',
      pollutant_id: 'uuid',
      value_state: 'text',
      method: 'text',
      lab_name: 'text',
      ingested_at: 'datetime',
      quality_status: 'text',
    },
    optional: {
      ...VALUE_FIELDS,
      analysed_at: 'datetime',
      reported_at: 'datetime',
      supersedes_id: 'uuid',
    },
    defaults: { quality_status: 'unreviewed' },
    choices: { value_state: VALUE_STATES, quality_status: QUALITY_STATUSES },
    references: {
      sample_id: 'uwm_samples',
      pollutant_id: 'uwm_pollutants',
      supersedes_id: 'uwm_lab_results',
    },
    variants: VALUE_VARIANTS,
  }),
  createUwmEntity({
    resource: 'bioassay_result',
    table: 'bioassay_results',
    required: {
      sample_id: 'uuid',
      assay_name: 'text',
      effect_endpoint: 'text',
      value_state: 'text',
      method: 'text',
      lab_name: 'text',
      ingested_at: 'datetime',
      quality_status: 'text',
    },
    optional: {
      ...VALUE_FIELDS,
      analysed_at: 'datetime',
      reported_at: 'datetime',
      supersedes_id: 'uuid',
    },
    defaults: { quality_status: 'unreviewed' },
    choices: { value_state: VALUE_STATES, quality_status: QUALITY_STATUSES },
    references: { sample_id: 'uwm_samples', supersedes_id: 'uwm_bioassay_results' },
    variants: VALUE_VARIANTS,
  }),
  createUwmEntity({
    resource: 'qa_review',
    table: 'qa_reviews',
    required: {
      subject_collection: 'text',
      subject_id: 'uuid',
      quality_status: 'text',
      reference_basis: 'text',
      reviewed_by: 'text',
      reviewed_at: 'datetime',
    },
    optional: { notes: 'text' },
    choices: {
      subject_collection: [
        'uwm_environmental_observations',
        'uwm_field_observations',
        'uwm_samples',
        'uwm_lab_results',
        'uwm_bioassay_results',
      ],
      quality_status: QUALITY_STATUSES,
    },
  }),
  createUwmEntity({
    resource: 'hypothesis',
    table: 'hypotheses',
    required: { kind: 'text', statement: 'text', status: 'text' },
    optional: {
      basis: 'text',
      pollutant_id: 'uuid',
      event_id: 'uuid',
      location_id: 'uuid',
      infrastructure_id: 'uuid',
      receiving_water_id: 'uuid',
    },
    defaults: { status: 'open' },
    choices: { kind: ['source', 'receptor'], status: ['open', 'supported', 'rejected'] },
    references: {
      pollutant_id: 'uwm_pollutants',
      event_id: 'uwm_events',
      location_id: 'uwm_locations',
      infrastructure_id: 'uwm_infrastructure',
      receiving_water_id: 'uwm_receiving_waters',
    },
    updatable: ['statement', 'status', 'basis'],
  }),
] as const;
