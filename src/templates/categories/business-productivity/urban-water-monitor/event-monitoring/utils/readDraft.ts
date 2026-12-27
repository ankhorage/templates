import type { BindingExpression } from '@ankhorage/contracts';

import literal from './literal.js';

/*** Read one form draft value from session state; an unset draft reads as empty. */
export default function readDraft(name: string): BindingExpression {
  return {
    kind: 'fallback',
    value: { capability: 'state.uwmEvents', path: name },
    fallback: literal(''),
  };
}
