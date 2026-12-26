import type { DataOperationIntent, DataOperationMethod } from '@ankhorage/contracts/data';

/**
 * The host operations this template binds, as published by the trusted Urban Water Monitor host of
 * `@ankhorage/projects`. They are restated as declarative data because that package depends on this
 * one; each operation id equals its capability id.
 */
export const DATA_EXCHANGE_HOST_OPERATIONS: readonly {
  readonly id: `projects.uwm.${string}`;
  readonly intent: DataOperationIntent;
  readonly method: DataOperationMethod;
  readonly path: string;
  readonly query: readonly string[];
}[] = [
  {
    id: 'projects.uwm.files.upload',
    intent: 'create',
    method: 'POST',
    path: '/files',
    query: [],
  },
  {
    id: 'projects.uwm.files.download',
    intent: 'read',
    method: 'GET',
    path: '/files',
    query: ['uri'],
  },
  {
    id: 'projects.uwm.science.export',
    intent: 'read',
    method: 'GET',
    path: '/exports',
    query: ['resource', 'format', 'representation'],
  },
];

/** Upload limits of the host: accepted media types and the largest decoded file. */
export const DATA_EXCHANGE_UPLOAD = {
  accept: [
    'application/json',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/xml',
    'image/heic',
    'image/jpeg',
    'image/png',
    'image/webp',
    'text/csv',
    'text/plain',
  ].join(','),
  maxSizeBytes: 10 * 1024 * 1024,
} as const;

/** Collections the host exports, with their labels. */
export const DATA_EXCHANGE_EXPORT_RESOURCES = [
  { value: 'environmental_observation', label: 'Environmental observations' },
  { value: 'field_observation', label: 'Field observations' },
  { value: 'model_estimate', label: 'Model estimates' },
  { value: 'sample', label: 'Samples' },
  { value: 'lab_result', label: 'Laboratory results' },
  { value: 'bioassay_result', label: 'Bioassay results' },
  { value: 'qa_review', label: 'Quality reviews' },
] as const;

export const DATASET_REPRESENTATIONS = [
  { value: 'raw', label: 'Raw' },
  { value: 'normalized', label: 'Normalized' },
] as const;
