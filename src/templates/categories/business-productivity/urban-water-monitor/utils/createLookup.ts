import type { BindingExpression, BindingLookupKey, SerializableValue } from '@ankhorage/contracts';

import { literal } from './literal.js';

/*** Resolve a closed set of cases; each value may be a literal or a nested expression. */
export function createLookup(
  source: BindingExpression,
  cases: readonly (readonly [BindingLookupKey, BindingExpression])[],
  fallback: SerializableValue,
): BindingExpression {
  return {
    kind: 'lookup',
    source,
    cases: cases.map(([key, value]) => ({ key, value })),
    fallback: literal(fallback),
  };
}
