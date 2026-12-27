import type { BindingExpression } from '@ankhorage/contracts';

import { STATE_NAMESPACE } from '../constants/sampling.js';

/*** Read one entry of the feature state namespace. */
export default function stateRef(path: string): BindingExpression {
  return { capability: `state.${STATE_NAMESPACE}`, path };
}
