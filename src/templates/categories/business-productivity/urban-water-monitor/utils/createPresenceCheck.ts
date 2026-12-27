import type { BindingExpression } from '@ankhorage/contracts';

import { literal } from './literal.js';

/*** Resolve to `true` only when every text value is present and not empty. */
export default function createPresenceCheck(
  values: readonly BindingExpression[],
): BindingExpression {
  return values.reduceRight<BindingExpression>(
    (rest, value) => ({
      kind: 'lookup',
      source: { kind: 'fallback', value, fallback: literal('') },
      cases: [{ key: '', value: literal(false) }],
      fallback: rest,
    }),
    literal(true),
  );
}
