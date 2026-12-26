import type { BindingExpression } from '@ankhorage/contracts';

import { LAB_STATE } from '../constants/laboratory.js';

/*** Read one session value of the laboratory namespace. */
export default function readLabState(path: string): BindingExpression {
  return { capability: `state.${LAB_STATE}`, path };
}
