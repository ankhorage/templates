import type { BindingExpression } from '@ankhorage/contracts';

import literal from './literal.js';
import stateRef from './stateRef.js';

/*** Read a state entry, treating a cleared input as absent so it is left out of the request. */
export default function optionalStateRef(path: string): BindingExpression {
  return {
    kind: 'lookup',
    source: stateRef(path),
    cases: [{ key: '', value: stateRef('absent') }],
    fallback: stateRef(path),
  };
}
