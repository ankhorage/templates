import type { BindingInputMap } from '@ankhorage/contracts';

import { API_PREFIX, STATE_NAMESPACE } from '../constants/sampling.js';
import type { RecordList } from '../types/sampling.js';
import literal from './literal.js';

/*** Declare the read of one collection; rows stay empty until the service answers. */
export default function createRecordList(resource: string, input?: BindingInputMap): RecordList {
  const capability = `${API_PREFIX}.${resource}.list` as const;
  const result = `${STATE_NAMESPACE}.${resource}`;
  return {
    loader: { capability, result, ...(input === undefined ? {} : { input }) },
    rows: { kind: 'fallback', value: { capability, result, path: 'data' }, fallback: literal([]) },
  };
}
