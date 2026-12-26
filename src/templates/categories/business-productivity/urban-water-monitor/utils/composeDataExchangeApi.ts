import type { DataOperationConfig, InternalRestApiDefinition } from '@ankhorage/contracts/data';

import { DATA_EXCHANGE_HOST_OPERATIONS } from '../constants/dataExchange.js';

/***
 * Declare the bound host operations on the one Urban Water Monitor API. The trusted host takes the
 * database API without them and declares the same endpoint itself.
 */
export default function composeDataExchangeApi(
  api: InternalRestApiDefinition,
): InternalRestApiDefinition {
  return {
    ...api,
    endpoints: {
      ...api.endpoints,
      uwm_host: {
        id: 'uwm_host',
        kind: 'http',
        path: '/host',
        operations: Object.fromEntries(
          DATA_EXCHANGE_HOST_OPERATIONS.map(
            ({ id, intent, method, path, query }): [string, DataOperationConfig] => [
              id,
              {
                id,
                intent,
                method,
                path,
                protocol: 'http',
                ...(query.length === 0
                  ? {}
                  : {
                      request: {
                        parameters: query.map((name) => ({
                          location: 'query' as const,
                          name,
                          required: true,
                          schema: { type: 'string' as const },
                        })),
                      },
                    }),
              },
            ],
          ),
        ),
      },
    },
    handlers: {
      ...api.handlers,
      ...Object.fromEntries(
        DATA_EXCHANGE_HOST_OPERATIONS.map(({ id }) => [id, { operationId: id, capability: id }]),
      ),
    },
  };
}
