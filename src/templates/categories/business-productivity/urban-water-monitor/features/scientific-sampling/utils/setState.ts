import type { BindingExpression, EventBinding } from '@ankhorage/contracts';

import { STATE_NAMESPACE } from '../constants/sampling.js';
import literal from './literal.js';

/*** Store one value below the feature state namespace. */
export default function setState(path: string, value: BindingExpression): EventBinding {
  return {
    target: {
      capability: 'state.set',
      input: { path: literal(`${STATE_NAMESPACE}.${path}`), value },
    },
  };
}
