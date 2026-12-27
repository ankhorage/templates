import type { BindingExpression } from '@ankhorage/contracts';

import { literal } from '../../utils/literal.js';
import readLabState from './readLabState.js';

/*** Disable an action until every listed session value holds non-blank text. */
export default function createDisabledUnlessFilled(paths: readonly string[]): BindingExpression {
  return paths.reduceRight<BindingExpression>(
    (rest, path) => ({
      kind: 'lookup',
      source: {
        kind: 'transform',
        value: { kind: 'fallback', value: readLabState(path), fallback: literal('') },
        transforms: ['trim', 'length'],
      },
      cases: [{ key: 0, value: literal(true) }],
      fallback: rest,
    }),
    literal(false),
  );
}
