import type { BindingExpression } from '@ankhorage/contracts';

import literal from './literal.js';
import recordField from './recordField.js';
import valueOr from './valueOr.js';

/*** Compose labelled record fields, saying which values the source did not record. */
export default function describeFields(
  fields: readonly (readonly [label: string, field: string])[],
): BindingExpression {
  return {
    kind: 'string',
    parts: fields.flatMap(([label, field], index) => [
      literal(`${index === 0 ? '' : ' · '}${label}: `),
      valueOr(recordField(field), 'not recorded'),
    ]),
  };
}
