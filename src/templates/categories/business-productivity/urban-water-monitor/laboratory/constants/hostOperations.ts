/** Largest file the host accepts, before base64 encoding. */
export const MAXIMUM_FILE_BYTES = 10 * 1024 * 1024;

export const IMPORT_MEDIA_TYPES = [
  'text/csv',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

/** Every media type the host accepts as a private source file. */
export const SOURCE_FILE_MEDIA_TYPES = [
  ...IMPORT_MEDIA_TYPES,
  'application/json',
  'application/pdf',
  'application/xml',
  'image/heic',
  'image/jpeg',
  'image/png',
  'image/webp',
  'text/plain',
];
