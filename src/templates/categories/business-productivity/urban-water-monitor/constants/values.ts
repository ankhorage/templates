import type { DbFieldType } from '@ankhorage/contracts/db';
import type { DataSchema } from '@ankhorage/contracts/data';

/**
 * What is known about one value. A measured zero is `quantified` with `value: 0`; a task that
 * yielded no sample is a task status and never a value.
 */
export const VALUE_STATES = [
  'quantified',
  'below_loq',
  'non_detect',
  'not_measured',
  'unknown',
] as const;

export const QUALITY_STATUSES = ['unreviewed', 'accepted', 'flagged', 'rejected'] as const;

/** Roles a report or dataset share is addressed to. Data for a host policy, not access control. */
export const AUDIENCE_ROLES = [
  'research_team',
  'municipality',
  'operator',
  'regulator',
  'ngo',
  'citizen_scientist',
] as const;

/** Fields every reported analytical or sensor value carries beside its `value_state`. */
export const VALUE_FIELDS: Readonly<Record<string, DbFieldType>> = {
  value: 'number',
  raw_value: 'text',
  qualifier: 'text',
  unit: 'text',
  lod: 'number',
  loq: 'number',
  reporting_limit: 'number',
  uncertainty: 'number',
  uncertainty_basis: 'text',
  reference_basis: 'text',
  source_record_id: 'text',
  provenance: 'json',
};

/** Only a quantified value has a number; a censored value keeps what was reported. */
export const VALUE_VARIANTS: readonly DataSchema[] = [
  {
    required: ['value_state', 'value', 'raw_value', 'unit'],
    properties: {
      value_state: { const: 'quantified' },
      value: { type: 'number' },
      raw_value: { type: 'string' },
      unit: { type: 'string' },
    },
  },
  {
    required: ['value_state', 'raw_value'],
    properties: {
      value_state: { enum: ['below_loq', 'non_detect'] },
      value: { type: 'null' },
      raw_value: { type: 'string' },
    },
  },
  {
    required: ['value_state'],
    properties: { value_state: { enum: ['not_measured', 'unknown'] }, value: { type: 'null' } },
  },
];
