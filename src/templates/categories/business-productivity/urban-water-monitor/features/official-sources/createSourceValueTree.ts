import type { BindingExpression, UiNode } from '@ankhorage/contracts';

import type { ScreenPart } from '../../types/dataExchange.js';
import { createBinding } from '../../utils/createBinding.js';
import { createNode } from '../../utils/createNode.js';
import { literal } from '../../utils/literal.js';
import { createSourceResultFields } from './createSourceResultFields.js';

/*** Display provider array dimensions without manufacturing normalized observations or flattening geometry. */
export function createSourceValueTree(id: string, coordinates: boolean): ScreenPart {
  return createLevel(id, coordinates, 0);
}

/*** Preserve up to four array dimensions; explicitly identify deeper structures rather than dropping them silently. */
function createLevel(id: string, coordinates: boolean, depth: number): ScreenPart {
  const alias = `sourceValue${depth}`;
  const capability = `context.${alias}` as const;
  const key = `${id}-level-${depth}`;
  const value: BindingExpression =
    depth === 0
      ? {
          capability: coordinates ? 'context.sourceRow' : 'context.sourceDetail',
          path: coordinates ? 'geometry.coordinates' : 'values',
        }
      : { capability };
  const length: BindingExpression = {
    kind: 'fallback',
    value: { kind: 'transform', value, transforms: ['length'] },
    fallback: literal(0),
  };
  const array: BindingExpression = {
    kind: 'lookup',
    source: length,
    cases: [{ key: 0, value: literal(false) }],
    fallback: literal(true),
  };
  const fields = createSourceResultFields(
    `${key}-value`,
    depth === 0 ? 'context.sourceDetail' : capability,
    ['status', 'value', 'rawValue'],
    depth === 0 ? 'values.' : '',
  );
  const next = depth < 4 ? createLevel(id, coordinates, depth + 1) : undefined;
  const nested: UiNode = next
    ? {
        ...createNode('View', `${key}-items`, { gap: 's' }, next.nodes),
        repeat: { source: value, itemAlias: `sourceValue${depth + 1}` },
      }
    : createNode('Text', `${key}-truncated`, {
        text: 'Additional array dimensions are present and are not expanded in this view.',
      });
  return {
    nodes: [
      createNode(
        'View',
        `${key}-scalar`,
        {},
        coordinates ? [createNode('Text', `${key}-coordinate`, { text: '' })] : fields.nodes,
      ),
      createNode('View', `${key}-array`, { gap: 's' }, [
        createNode('Text', `${key}-dimension`, { text: '' }),
        nested,
      ]),
    ],
    dataBindings: {
      ...(coordinates
        ? createBinding(`${key}-coordinate`, 'Text', {
            props: {
              text: {
                kind: 'fallback',
                value: { kind: 'transform', value, transforms: ['string'] },
                fallback: literal('No scalar coordinate supplied'),
              },
            },
          })
        : fields.dataBindings),
      ...createBinding(`${key}-scalar`, 'View', {
        props: {
          when: {
            kind: 'lookup',
            source: array,
            cases: [{ key: true, value: literal(false) }],
            fallback: literal(true),
          },
        },
      }),
      ...createBinding(`${key}-array`, 'View', { props: { when: array } }),
      ...createBinding(`${key}-dimension`, 'Text', {
        props: {
          text: {
            kind: 'string',
            parts: [literal(`Array dimension ${depth + 1}; entries: `), length],
          },
        },
      }),
      ...next?.dataBindings,
    },
  };
}
