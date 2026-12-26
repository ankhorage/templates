import type { DataEndpointConfig } from '@ankhorage/contracts/data';

/** Operation id of the private upload that `@ankhorage/projects` publishes for this application. */
export const FILE_UPLOAD_OPERATION = 'projects.uwm.files.upload';

/** Host operations the composed internal API has to declare beside the database operations. */
export const HOST_ENDPOINTS: Readonly<Record<string, DataEndpointConfig>> = {
  uwm_host: {
    id: 'uwm_host',
    kind: 'http',
    path: '/host',
    operations: {
      [FILE_UPLOAD_OPERATION]: {
        id: FILE_UPLOAD_OPERATION,
        intent: 'create',
        method: 'POST',
        path: '/files',
        protocol: 'http',
        request: {
          contentType: 'application/json',
          schema: {
            type: 'object',
            required: ['contentType', 'base64'],
            properties: {
              contentType: { type: 'string' },
              name: { type: 'string' },
              base64: { type: 'string' },
            },
          },
        },
      },
    },
  },
};

/** Largest file the upload service accepts. */
export const MAXIMUM_UPLOAD_BYTES = 10 * 1024 * 1024;

/** Upload controls with the media types the service stores. */
export const UPLOAD_KINDS = [
  { type: 'image', label: 'Add photo', accept: 'image/jpeg,image/png,image/webp,image/heic' },
  {
    type: 'file',
    label: 'Add file',
    accept: [
      'application/pdf',
      'text/csv',
      'text/plain',
      'application/json',
      'application/xml',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ].join(','),
  },
] as const;
