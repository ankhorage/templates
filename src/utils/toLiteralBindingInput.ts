import type { BindingInputMap } from '@ankhorage/contracts';

import { toStructureValue } from '../authoring/toStructureValue.js';

/*** Serialize one serializable operation input as literal binding expressions. */
export function toLiteralBindingInput(input: object): BindingInputMap {
  return Object.fromEntries(
    Object.entries(input).map(([key, value]) => [
      key,
      { kind: 'literal' as const, value: toStructureValue(value) },
    ]),
  );
}
