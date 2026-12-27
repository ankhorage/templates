/** Published host operation of `@ankhorage/projects`; the composing application declares it. */
export const FILE_UPLOAD_OPERATION = 'projects.uwm.files.upload';

/** Picker limit; the trusted host validates every upload itself. */
export const MAXIMUM_UPLOAD_BYTES = 10 * 1024 * 1024;

/** Upload controls with the media types their pickers offer. */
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
