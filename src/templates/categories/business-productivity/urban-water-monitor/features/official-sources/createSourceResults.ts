import type { BindingExpression, UiNode } from '@ankhorage/contracts';

import type { ScreenPart } from '../../types/dataExchange.js';
import type { OfficialSourceOperation } from '../../types/officialSources.js';
import { createBinding } from '../../utils/createBinding.js';
import { createNode } from '../../utils/createNode.js';
import { literal } from '../../utils/literal.js';
import { SOURCE_RETRIEVE } from './constants/operations.js';
import { createSourceValueTree } from './createSourceValueTree.js';
import { createSourceResultFields } from './createSourceResultFields.js';

/*** Keep host result groups, their evidence classes and nested provider records separate. */
export function createSourceResults(id: string, operation: OfficialSourceOperation): ScreenPart {
  const group = createSourceResultFields(`${id}-group`, 'context.sourceGroup', [
    'kind',
    'status',
    'totalCount',
    ...(operation.details ?? []).map((path) => `data.${path}`),
  ]);
  const rows = createSourceResultFields(`${id}-row`, 'context.sourceRow', operation.columns);
  const nested = createSourceResultFields(
    `${id}-nested`,
    'context.sourceDetail',
    operation.nested?.columns ?? [],
  );
  const series =
    operation.operation === 'file.get-recent-json'
      ? createSourceValueTree(`${id}-series`, false)
      : { nodes: [], dataBindings: {} };
  const geometry =
    operation.operation === 'feature.get'
      ? createSourceValueTree(`${id}-geometry`, true)
      : { nodes: [], dataBindings: {} };
  const path = operation.collection ? `data.${operation.collection}` : 'data';
  const source: BindingExpression = { capability: 'context.sourceGroup', path };
  return {
    nodes: [
      createNode('Text', `${id}-result-note`, {
        text: 'Latest retrieved selection only. Missing fields are not zero. Metadata is not a measurement. An absent group status does not confirm completeness. Dataset series retain their original dimensions; nested arrays preserve their dimensions (up to four levels are expanded).',
      }),
      {
        ...createNode('View', `${id}-groups`, { gap: 'm' }, [
          ...group.nodes,
          {
            ...createNode('View', `${id}-diagnostics`, {}, [
              createNode('Text', `${id}-diagnostic`, { text: '' }),
            ]),
            repeat: {
              source: { capability: 'context.sourceGroup', path: 'diagnostics' },
              itemAlias: 'sourceDiagnostic',
            },
          },
          {
            ...createNode('Card', `${id}-result-rows`, { compact: true }, [
              ...rows.nodes,
              ...geometry.nodes,
              ...(operation.nested
                ? [
                    {
                      ...createNode('View', `${id}-details`, { gap: 's' }, [
                        ...nested.nodes,
                        ...series.nodes,
                      ]),
                      repeat: {
                        source: { capability: 'context.sourceRow', path: operation.nested.path },
                        itemAlias: 'sourceDetail',
                      },
                    } satisfies UiNode,
                  ]
                : []),
            ]),
            repeat: {
              source: operation.single ? { kind: 'array', items: [source] } : source,
              itemAlias: 'sourceRow',
              empty: [
                createNode('Text', `${id}-empty`, {
                  text: 'No records returned in this result group.',
                }),
              ],
            },
          },
        ]),
        repeat: {
          source: { capability: SOURCE_RETRIEVE, result: `${id}.retrieved`, path: 'data.results' },
          itemAlias: 'sourceGroup',
          empty: [
            createNode('Text', `${id}-no-response`, {
              text: 'No retrieved result groups. Retrieve a selection to inspect the source response.',
            }),
          ],
        },
      },
    ],
    dataBindings: {
      ...group.dataBindings,
      ...rows.dataBindings,
      ...nested.dataBindings,
      ...series.dataBindings,
      ...geometry.dataBindings,
      ...createBinding(`${id}-diagnostic`, 'Text', {
        props: {
          text: {
            kind: 'string',
            parts: [
              {
                kind: 'fallback',
                value: { capability: 'context.sourceDiagnostic', path: 'code' },
                fallback: literal('Diagnostic'),
              },
              literal(': '),
              {
                kind: 'fallback',
                value: { capability: 'context.sourceDiagnostic', path: 'message' },
                fallback: literal('No message supplied'),
              },
            ],
          },
        },
      }),
    },
  };
}
