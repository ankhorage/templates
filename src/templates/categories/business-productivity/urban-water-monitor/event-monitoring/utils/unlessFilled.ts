import type { BindingExpression } from '@ankhorage/contracts';

import literal from './literal.js';
import readDraft from './readDraft.js';

/***
 * Disable an action until every named draft holds a non-blank value, then apply `filled`. No draft
 * receives a default.
 */
export default function unlessFilled(
  names: readonly string[],
  filled: BindingExpression = literal(false),
): BindingExpression {
  return names.reduceRight<BindingExpression>(
    (rest, name) => ({
      kind: 'lookup',
      source: { kind: 'transform', value: readDraft(name), transforms: ['trim', 'length'] },
      cases: [{ key: 0, value: literal(true) }],
      fallback: rest,
    }),
    filled,
  );
}
