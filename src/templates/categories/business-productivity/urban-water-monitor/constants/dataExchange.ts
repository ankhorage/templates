import { UWM_FILE_UPLOAD_POLICY } from '@ankhorage/projects';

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
  maxSizeBytes: UWM_FILE_UPLOAD_POLICY.maximumDecodedByteLength,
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
