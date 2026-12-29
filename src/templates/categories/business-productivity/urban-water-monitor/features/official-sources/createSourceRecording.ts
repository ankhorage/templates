import type { BindingExpression } from '@ankhorage/contracts';

import { createBinding } from '../../utils/createBinding.js';
import { createNode } from '../../utils/createNode.js';
import { createSetStateAction } from '../../utils/createSetStateAction.js';
import { literal } from '../../utils/literal.js';
import { readState } from '../../utils/readState.js';
import { NAWA_RECORD, SOURCE_RECORD, SOURCE_RETRIEVE } from './constants/operations.js';
import { createSourceResultFields } from './createSourceResultFields.js';
import { createSourceStatus } from './createSourceStatus.js';

/*** Require explicit consent to re-fetch and record the reviewed source selection, never edited drafts. */
export function createSourceRecording(
  id: string,
  source: string,
  operation: string,
  fields: readonly string[],
) {
  const nawa = source === 'bafu-nawa-trend';
  const capability = nawa ? NAWA_RECORD : SOURCE_RECORD;
  const label = nawa
    ? 'NAWA'
    : source === 'bafu-hydrology'
      ? 'BAFU Hydrology'
      : source === 'meteoswiss-stac'
        ? 'SwissMetNet'
        : 'Datalakes';
  const eligible: BindingExpression =
    source === 'datalakes'
      ? {
          kind: 'lookup',
          source: {
            capability: SOURCE_RETRIEVE,
            result: `${id}.retrieved`,
            path: 'data.results.0.kind',
          },
          cases: [
            {
              key: 'dataset-series',
              value: {
                kind: 'lookup',
                source: {
                  capability: SOURCE_RETRIEVE,
                  result: `${id}.retrieved`,
                  path: 'data.results.0.data.dataset.dataKind',
                },
                cases: [
                  {
                    key: 'observation',
                    value: {
                      kind: 'lookup',
                      source: {
                        capability: SOURCE_RETRIEVE,
                        result: `${id}.retrieved`,
                        path: 'data.results.0.data.projection.status',
                      },
                      cases: [{ key: 'complete', value: literal(true) }],
                      fallback: literal(false),
                    },
                  },
                ],
                fallback: literal(false),
              },
            },
          ],
          fallback: literal(false),
        }
      : literal(true);
  const enabled: BindingExpression = {
    kind: 'lookup',
    source: readState(`${id}.confirmed`, false),
    cases: [
      {
        key: true,
        value: {
          kind: 'lookup',
          source: { capability: SOURCE_RETRIEVE, result: `${id}.retrieved`, path: 'data.status' },
          cases: [{ key: 'retrieved', value: eligible }],
          fallback: literal(false),
        },
      },
    ],
    fallback: literal(false),
  };
  const selection = createSourceResultFields(
    `${id}-record-selection`,
    'state.urbanWater',
    fields,
    `${id}.recordSelection.values.`,
  );
  const outcomes = createSourceResultFields(`${id}-outcome`, 'context.recordOutcome', [
    'resource',
    'status',
    'id',
    'reason',
  ]);
  return {
    nodes: [
      createNode('Card', `${id}-recording`, { title: `Authorize ${label} recording` }, [
        createNode('Text', `${id}-record-explanation`, {
          text: `Review the retrieved selection, measurements and provenance above. Confirmation authorizes a new host retrieval of that exact selection, which may have changed at the provider. The host validates supported rows before reconciliation. Separate read, record and entity grants are required. ${operation === 'file.get-recent-json' ? 'Only complete, uniquely identified flat observations qualify; ambiguous series and model results without a published model version are excluded.' : ''}`,
        }),
        createNode('Switch', `${id}-confirm`, {
          checked: false,
          children: `I confirm this retrieved ${label} selection and authorize its re-fetch and storage.`,
        }),
        createNode('Button', `${id}-record`, {
          children: `Record confirmed ${label} measurements`,
          disabled: true,
        }),
        createNode('Text', `${id}-record-status`, { text: '' }),
        createNode('Text', `${id}-record-summary`, { text: '' }),
        createNode('Text', `${id}-record-empty`, { text: '' }),
        createNode('Text', `${id}-record-selection-title`, {
          text: 'Last recording attempt used this selection. Host-confirmed outcomes, if returned:',
        }),
        ...selection.nodes,
        {
          ...createNode('View', `${id}-outcomes`, { gap: 's' }, outcomes.nodes),
          repeat: {
            source: { capability, result: `${id}.recorded`, path: 'data.outcomes' },
            itemAlias: 'recordOutcome',
          },
        },
      ]),
    ],
    dataBindings: {
      ...outcomes.dataBindings,
      ...selection.dataBindings,
      ...createBinding(`${id}-confirm`, 'Switch', {
        props: { checked: readState(`${id}.confirmed`, false) },
        events: {
          checkedChange: [
            createSetStateAction(`${id}.confirmed`, {
              capability: 'switch.checkedChange',
              path: 'payload.checked',
            }),
          ],
        },
      }),
      ...createBinding(`${id}-record`, 'Button', {
        props: {
          disabled: {
            kind: 'lookup',
            source: enabled,
            cases: [{ key: true, value: literal(false) }],
            fallback: literal(true),
          },
        },
        events: {
          press: [
            {
              ...createSetStateAction(`${id}.recordSelection`, readState(`${id}.selection`, {})),
              when: { source: enabled, operator: 'eq', value: literal(true) },
            },
            {
              target: {
                capability,
                input: { body: readState(`${id}.selection`, {}) },
                result: `${id}.recorded`,
              },
              when: { source: enabled, operator: 'eq', value: literal(true) },
            },
          ],
        },
      }),
      ...createBinding(`${id}-record-status`, 'Text', {
        props: { text: createSourceStatus(`${id}-record`, true) },
      }),
      ...createBinding(`${id}-record-summary`, 'Text', {
        props: {
          text: {
            kind: 'string',
            parts: [
              literal('Last confirmed host response status: '),
              {
                kind: 'fallback',
                value: { capability, result: `${id}.recorded`, path: 'data.status' },
                fallback: literal('unconfirmed'),
              },
              literal('; recorded: '),
              {
                kind: 'fallback',
                value: {
                  kind: 'transform',
                  value: { capability, result: `${id}.recorded`, path: 'data.recorded' },
                  transforms: ['string'],
                },
                fallback: literal('unconfirmed'),
              },
            ],
          },
        },
      }),
      ...createBinding(`${id}-record-empty`, 'Text', {
        props: {
          text: {
            kind: 'lookup',
            source: { capability, result: `${id}.recorded`, path: 'data.status' },
            cases: [{ key: 'missing', value: literal(`No ${label} rows found. Recorded: 0.`) }],
            fallback: literal('Reconciliation outcomes returned by the host, if any:'),
          },
        },
      }),
    },
  };
}
