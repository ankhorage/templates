import type { BindingExpression, EventBinding } from '@ankhorage/contracts';

import literal from './literal.js';

/*** Keep one form draft value in session state. */
export default function writeDraft(name: string, value: BindingExpression): EventBinding {
  return {
    target: { capability: 'state.set', input: { path: literal(`uwmEvents.${name}`), value } },
  };
}
