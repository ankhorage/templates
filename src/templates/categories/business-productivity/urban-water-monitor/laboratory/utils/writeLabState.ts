import type { BindingCondition, BindingExpression, EventBinding } from '@ankhorage/contracts';

import { literal } from '../../utils/literal.js';
import { LAB_STATE } from '../constants/laboratory.js';

/*** Write one session value of the laboratory namespace; without a value the entry is removed. */
export default function writeLabState(
  path: string,
  value?: BindingExpression,
  when?: BindingCondition,
): EventBinding {
  const input = { path: literal(`${LAB_STATE}.${path}`) };
  return {
    target:
      value === undefined
        ? { capability: 'state.delete', input }
        : { capability: 'state.set', input: { ...input, value } },
    ...(when === undefined ? {} : { when }),
  };
}
