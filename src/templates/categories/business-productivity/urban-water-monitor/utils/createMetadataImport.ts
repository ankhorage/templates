import type { BindingExpression, UiNode } from '@ankhorage/contracts';

import type { ScreenPart } from '../types/dataExchange.js';
import { createBinding } from './createBinding.js';
import { createNode } from './createNode.js';
import { createSetStateAction } from './createSetStateAction.js';
import { literal } from './literal.js';
import { readState } from './readState.js';

const IMPORT = 'api.urban-water-monitor.projects.uwm.scientific-metadata.import' as const;
const RESULT = 'metadata.import';
const DRAFT = 'metadata.importFile';
const MAXIMUM_FILE_BYTES = 10 * 1024 * 1024;

/*** Bind an external JSON upload to the trusted metadata reconciliation operation. */
export default function createMetadataImport(): ScreenPart {
  const outcome: BindingExpression = { capability: 'context.metadata-import-outcome' };
  const value = (path: string): BindingExpression => ({ ...outcome, path });
  const optional = (path: string): BindingExpression => ({
    kind: 'fallback',
    value: value(path),
    fallback: literal(''),
  });
  const rows: BindingExpression = {
    kind: 'fallback',
    value: { capability: IMPORT, result: RESULT, path: 'data.outcomes' },
    fallback: {
      kind: 'fallback',
      value: { capability: 'runtime.eventOperation', path: 'failureDetail.outcomes' },
      fallback: literal([]),
    },
  };
  const outcomeNode: UiNode = {
    ...createNode('View', 'metadata-import-outcomes', { gap: 's' }, [
      createNode('Text', 'metadata-import-outcome-row', { text: '' }),
    ]),
    repeat: {
      source: rows,
      itemAlias: 'metadata-import-outcome',
      keyPath: 'rowIndex',
      empty: [
        createNode('Text', 'metadata-import-no-outcomes', {
          text: 'No reconciliation outcomes reported.',
        }),
      ],
    },
  };
  return {
    nodes: [
      createNode('Heading', 'metadata-import-title', { text: 'Import external JSON', level: 2 }),
      createNode('Text', 'metadata-import-note', {
        text: 'Choose a JSON file containing the published scientific metadata profile envelope. The trusted host checks the profile and reconciles at most 200 records. Review each outcome before retrying an incomplete import.',
      }),
      createNode('Uploader', 'metadata-import-file', {
        label: 'Scientific metadata JSON file',
        type: 'file',
        accept: 'application/json',
        maxSizeBytes: MAXIMUM_FILE_BYTES,
      }),
      createNode('Button', 'metadata-import-submit', { children: 'Import metadata' }),
      createNode('Text', 'metadata-import-status', { text: '' }),
      outcomeNode,
    ],
    dataBindings: {
      ...createBinding('metadata-import-file', 'Uploader', {
        props: { value: readState(DRAFT, null) },
        events: {
          valueChange: [
            createSetStateAction(DRAFT, {
              capability: 'uploader.valueChange',
              path: 'payload.value',
            }),
          ],
        },
      }),
      ...createBinding('metadata-import-submit', 'Button', {
        events: {
          press: [
            {
              target: {
                capability: IMPORT,
                input: { body: readState(DRAFT, null) },
                result: RESULT,
              },
            },
          ],
        },
      }),
      ...createBinding('metadata-import-status', 'Text', {
        props: {
          text: {
            kind: 'fallback',
            value: {
              kind: 'string',
              parts: [
                literal('Import confirmed by host. Outcomes: '),
                {
                  kind: 'transform',
                  value: { capability: IMPORT, result: RESULT, path: 'data.outcomes' },
                  transforms: ['length', 'string'],
                },
              ],
            },
            fallback: {
              kind: 'fallback',
              value: { capability: 'runtime.eventOperation', path: 'errorMessage' },
              fallback: literal(''),
            },
          },
        },
      }),
      ...createBinding('metadata-import-outcome-row', 'Text', {
        props: {
          text: {
            kind: 'string',
            parts: [
              literal('Record '),
              value('rowIndex'),
              literal(' · '),
              optional('resource'),
              literal(' · '),
              value('status'),
              literal(' · '),
              optional('code'),
              literal(' '),
              optional('id'),
            ],
          },
        },
      }),
    },
  };
}
