import createUwmEntity from '../utils/createUwmEntity.js';
import { AUDIENCE_ROLES } from './values.js';

const REPRESENTATIONS = ['raw', 'normalized'];

/**
 * Preserved dataset files, their project and role shares and their explicit publications. A file
 * record is append-only and snapshots source and license; shares and publications can be removed.
 */
export const EXCHANGE_ENTITIES = [
  createUwmEntity({
    resource: 'dataset_version',
    table: 'dataset_versions',
    required: {
      source_dataset_id: 'uuid',
      version: 'text',
      representation: 'text',
      file_name: 'text',
      media_type: 'text',
      uri: 'text',
      checksum: 'text',
      provider: 'text',
      license: 'text',
      retrieved_at: 'datetime',
      ingested_at: 'datetime',
    },
    optional: {
      source_url: 'text',
      method: 'text',
      recorded_by: 'text',
      supersedes_id: 'uuid',
      provenance: 'json',
    },
    choices: { representation: REPRESENTATIONS },
    references: {
      source_dataset_id: 'uwm_source_datasets',
      supersedes_id: 'uwm_dataset_versions',
    },
    generated: { id: 'uuid', ingested_at: 'utc-receipt-time' },
  }),
  createUwmEntity({
    resource: 'dataset_share',
    table: 'dataset_shares',
    required: {
      dataset_version_id: 'uuid',
      project_ref: 'text',
      audience_role: 'text',
      shared_at: 'datetime',
    },
    optional: { shared_by: 'text' },
    choices: { audience_role: AUDIENCE_ROLES },
    references: { dataset_version_id: 'uwm_dataset_versions' },
    generated: { id: 'uuid', shared_at: 'utc-receipt-time' },
    removable: true,
  }),
  createUwmEntity({
    resource: 'source_dataset_site',
    table: 'source_dataset_sites',
    required: { source_dataset_id: 'uuid', location_id: 'uuid' },
    optional: { source_site_id: 'text', valid_from: 'datetime', valid_to: 'datetime' },
    references: { source_dataset_id: 'uwm_source_datasets', location_id: 'uwm_locations' },
  }),
  createUwmEntity({
    resource: 'scientific_contact',
    table: 'scientific_contacts',
    required: { name: 'text', role: 'text' },
    optional: { organization: 'text', email: 'text', orcid: 'text' },
    updatable: ['name', 'role', 'organization', 'email', 'orcid'],
  }),
  createUwmEntity({
    resource: 'source_dataset_contact',
    table: 'source_dataset_contacts',
    required: { source_dataset_id: 'uuid', contact_id: 'uuid', role: 'text' },
    references: { source_dataset_id: 'uwm_source_datasets', contact_id: 'uwm_scientific_contacts' },
  }),
  createUwmEntity({
    resource: 'published_dataset',
    table: 'published_datasets',
    required: {
      dataset_version_id: 'uuid',
      title: 'text',
      provider: 'text',
      license: 'text',
      version: 'text',
      representation: 'text',
      file_name: 'text',
      uri: 'text',
      checksum: 'text',
      published_at: 'datetime',
    },
    optional: { published_by: 'text', doi: 'text' },
    choices: { representation: REPRESENTATIONS },
    references: { dataset_version_id: 'uwm_dataset_versions' },
    generated: { id: 'uuid', published_at: 'utc-receipt-time' },
    published: true,
    removable: true,
  }),
] as const;
