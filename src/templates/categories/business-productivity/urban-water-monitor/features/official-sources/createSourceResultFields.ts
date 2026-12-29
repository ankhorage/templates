import type { BindingExpression } from '@ankhorage/contracts';

import { createBinding } from '../../utils/createBinding.js';
import { createNode } from '../../utils/createNode.js';
import { literal } from '../../utils/literal.js';

/*** Render published scalar fields without coercing missing, censored or boolean data to numbers. */
export function createSourceResultFields(
  id: string,
  capability: `${string}.${string}`,
  fields: readonly string[],
  prefix = '',
) {
  return {
    nodes: fields.map((field, index) =>
      createNode('Text', `${id}-${index}`, { text: '', variant: 'bodySmall' }),
    ),
    dataBindings: Object.assign(
      {},
      ...fields.map((field, index) =>
        createBinding(`${id}-${index}`, 'Text', {
          props: {
            text: {
              kind: 'string',
              parts: [literal(`${field}: `), scalar({ capability, path: `${prefix}${field}` })],
            },
          },
        }),
      ),
    ),
  };
}

/*** Preserve zero and explicitly render booleans; unavailable scalars stay visibly unavailable. */
function scalar(value: BindingExpression): BindingExpression {
  return {
    kind: 'lookup',
    source: value,
    cases: [
      { key: true, value: literal('true') },
      { key: false, value: literal('false') },
    ],
    fallback: {
      kind: 'fallback',
      value: { kind: 'transform', value, transforms: ['string'] },
      fallback: literal('Not supplied / not a scalar'),
    },
  };
}
