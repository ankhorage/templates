import type { BindingExpression, EventBinding } from '@ankhorage/contracts';

import { literal } from './literal.js';

/*** Write one Urban Water Monitor state entry from a component event. */
export function createSetStateAction(path: string, value: BindingExpression): EventBinding {
  return {
    target: {
      capability: 'state.set',
      input: { path: literal(`urbanWater.${path}`), value },
    },
  };
}
