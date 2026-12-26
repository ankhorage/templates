import type { BindingExpression } from '@ankhorage/contracts';

import type { ScreenPart } from '../types/dataExchange.js';
import { createBinding } from './createBinding.js';
import { createNode } from './createNode.js';
import { literal } from './literal.js';

/*** Offer a download link only after an operation returned an address for it. */
export default function createPreparedLink(input: {
  readonly id: string;
  readonly href: BindingExpression;
  readonly fileName: BindingExpression;
}): ScreenPart {
  const { id } = input;
  const href: BindingExpression = { kind: 'fallback', value: input.href, fallback: literal('') };
  return {
    nodes: [
      createNode('View', `${id}-ready`, { when: false }, [
        createNode('Link', id, { href: '', download: true }),
      ]),
    ],
    dataBindings: {
      ...createBinding(`${id}-ready`, 'View', {
        props: {
          when: {
            kind: 'lookup',
            source: href,
            cases: [{ key: '', value: literal(false) }],
            fallback: literal(true),
          },
        },
      }),
      ...createBinding(id, 'Link', {
        props: {
          href,
          downloadFilename: input.fileName,
          children: { kind: 'string', parts: [literal('Download '), input.fileName] },
        },
      }),
    },
  };
}
