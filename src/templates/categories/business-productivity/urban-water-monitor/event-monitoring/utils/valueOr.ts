import type { BindingExpression } from '@ankhorage/contracts';

import literal from './literal.js';

/*** Replace both an unset value and a stored database null with the given fallback. */
export default function valueOr(value: BindingExpression, fallback: string): BindingExpression {
  return {
    kind: 'lookup',
    source: value,
    cases: [{ key: null, value: literal(fallback) }],
    fallback: { kind: 'fallback', value, fallback: literal(fallback) },
  };
}
