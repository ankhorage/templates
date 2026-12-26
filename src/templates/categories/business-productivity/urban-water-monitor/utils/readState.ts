import type { BindingExpression, SerializableValue } from '@ankhorage/contracts';

import { literal } from './literal.js';

/*** Read one Urban Water Monitor state entry with a deterministic fallback. */
export function readState(path: string, fallback: SerializableValue): BindingExpression {
  return {
    kind: 'fallback',
    value: { capability: 'state.urbanWater', path },
    fallback: literal(fallback),
  };
}
