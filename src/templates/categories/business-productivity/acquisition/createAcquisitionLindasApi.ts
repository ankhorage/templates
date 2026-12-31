import type {
  ExternalRestApiDefinition,
  DataOperationConfig,
  DataOperationParameter,
} from '@ankhorage/contracts/data';
import { createLindasZefixOpenDataApi } from '@ankhorage/data-sources';

/*** Describe one fixed-shape LINDAS search that the trusted Projects host translates into its bounded query. */
function searchOperation(
  id: string,
  name: string,
  parameters: readonly DataOperationParameter[],
): DataOperationConfig {
  return {
    id,
    endpointId: 'company-discovery',
    name,
    protocol: 'http',
    intent: 'read',
    method: 'POST',
    path: '/query/',
    request: { parameters: [...parameters] },
  };
}

/*** Name one JSON body input of a LINDAS search. */
function bodyParameter(
  name: string,
  type: 'integer' | 'string',
  required = false,
): DataOperationParameter {
  return { name, location: 'body', required, schema: { type } };
}

/*** Declare the published LINDAS discovery API together with the text and UID searches of the trusted host. */
export default function createAcquisitionLindasApi(): ExternalRestApiDefinition {
  const api = createLindasZefixOpenDataApi();
  const discovery = api.endpoints['company-discovery'];
  if (discovery === undefined) throw new Error('LINDAS must publish its discovery endpoint.');

  return {
    ...api,
    endpoints: {
      ...api.endpoints,
      'company-discovery': {
        ...discovery,
        operations: {
          ...discovery.operations,
          'company.search-by-text': searchOperation(
            'company.search-by-text',
            'Search companies by text',
            [
              bodyParameter('text', 'string', true),
              bodyParameter('limit', 'integer', true),
              bodyParameter('offset', 'integer'),
              bodyParameter('cantonId', 'integer'),
              bodyParameter('municipalityId', 'integer'),
            ],
          ),
          'company.search-by-uid': searchOperation(
            'company.search-by-uid',
            'Search companies by UID',
            [
              bodyParameter('uid', 'string', true),
              bodyParameter('limit', 'integer', true),
              bodyParameter('offset', 'integer'),
            ],
          ),
        },
      },
    },
  };
}
