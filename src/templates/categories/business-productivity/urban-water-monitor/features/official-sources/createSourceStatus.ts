import type { BindingExpression } from '@ankhorage/contracts';

import { literal } from '../../utils/literal.js';

/*** Scope transient status to the originating button and preserve unconfirmed-write semantics. */
export function createSourceStatus(nodeId: string, record: boolean): BindingExpression {
  return {
    kind: 'lookup',
    source: { capability: 'runtime.eventOperation', path: 'nodeId' },
    cases: [
      {
        key: nodeId,
        value: {
          kind: 'lookup',
          source: { capability: 'runtime.eventOperation', path: 'status' },
          cases: [
            {
              key: 'loading',
              value: literal(
                record
                  ? 'Recording the confirmed selection…'
                  : 'Retrieving from the official source…',
              ),
            },
            {
              key: 'success',
              value: literal(
                record
                  ? 'Host returned. Review the recording outcomes below; no count is inferred.'
                  : 'Request completed. Review result classification, coverage and diagnostics below; retrieval does not imply complete or fresh data.',
              ),
            },
            {
              key: 'error',
              value: {
                kind: 'string',
                parts: [
                  literal(
                    record
                      ? 'Recording not confirmed; partial writes may exist. Review stored records before retrying. Host code: '
                      : 'Retrieval failed or incomplete. No complete result is assumed. Host code: ',
                  ),
                  {
                    kind: 'fallback',
                    value: { capability: 'runtime.eventOperation', path: 'errorCode' },
                    fallback: literal('unavailable'),
                  },
                ],
              },
            },
          ],
          fallback: literal('Not requested.'),
        },
      },
    ],
    fallback: literal(
      'Latest confirmed response is shown below, if available. No current request status is assumed.',
    ),
  };
}
