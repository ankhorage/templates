import type { DataOperationConfig, InternalRestApiDefinition } from '@ankhorage/contracts/data';

import { HOST_OPERATIONS } from './constants/hostOperations.js';

/***
 * Declare the host operations the laboratory screens call beside the database operations. The
 * result belongs to the client manifest; the trusted host still receives the plain database API
 * and composes its own handlers. Only the declared rejection codes may reach a screen.
 */
export default function createLaboratoryApi(
  database: InternalRestApiDefinition,
): InternalRestApiDefinition {
  const operations: readonly DataOperationConfig[] = [
    {
      id: HOST_OPERATIONS.upload,
      intent: 'create',
      protocol: 'http',
      method: 'POST',
      path: '/files',
      validationError: { codePath: 'error.code', codes: ['invalid_file'] },
    },
    {
      id: HOST_OPERATIONS.download,
      intent: 'read',
      protocol: 'http',
      method: 'GET',
      path: '/files',
      request: {
        parameters: [
          { location: 'query', name: 'uri', required: true, schema: { type: 'string' } },
        ],
      },
    },
    {
      id: HOST_OPERATIONS.labImport,
      intent: 'create',
      protocol: 'http',
      method: 'POST',
      path: '/lab-imports',
      validationError: { codePath: 'error.code', codes: ['import_rejected', 'invalid_file'] },
    },
  ];
  return {
    ...database,
    endpoints: {
      ...database.endpoints,
      uwm_host: {
        id: 'uwm_host',
        kind: 'http',
        path: '/host',
        operations: Object.fromEntries(operations.map((operation) => [operation.id, operation])),
      },
    },
  };
}
