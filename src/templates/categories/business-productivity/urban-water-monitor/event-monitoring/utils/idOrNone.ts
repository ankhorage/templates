import type { BindingExpression } from '@ankhorage/contracts';

import valueOr from './valueOr.js';

/** A valid identifier no record uses, so an absent relation never widens a query to every row. */
const NO_RECORD_ID = '00000000-0000-0000-0000-000000000000';

/*** Filter by a related identifier, matching nothing while that relation is unknown. */
export default function idOrNone(value: BindingExpression): BindingExpression {
  return valueOr(value, NO_RECORD_ID);
}
