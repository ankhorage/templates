import type { BindingExpression } from '@ankhorage/contracts';

import { createBinding } from '../../utils/createBinding.js';
import { createNode } from '../../utils/createNode.js';
import { createSetStateAction } from '../../utils/createSetStateAction.js';
import { literal } from '../../utils/literal.js';
import { readState } from '../../utils/readState.js';
import { NAWA_RECORD, SOURCE_RETRIEVE } from './constants/operations.js';
import { createSourceResultFields } from './createSourceResultFields.js';
import { createSourceStatus } from './createSourceStatus.js';

/*** Require explicit consent to re-fetch and record the last retrieved NAWA selection, never edited drafts. */
export function createNawaRecording(id: string) {
  const enabled: BindingExpression = {
    kind: 'lookup',
    source: readState(`${id}.confirmed`, false),
    cases: [
      {
        key: true,
        value: {
          kind: 'lookup',
          source: { capability: SOURCE_RETRIEVE, result: `${id}.retrieved`, path: 'data.status' },
          cases: [{ key: 'retrieved', value: literal(true) }],
          fallback: literal(false),
        },
      },
    ],
    fallback: literal(false),
  };
  const selection = createSourceResultFields(
    `${id}-record-selection`,
    'state.urbanWater',
    ['stationId', 'from', 'to'],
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
      createNode('Card', `${id}-recording`, { title: 'Authorize NAWA recording' }, [
        createNode('Text', `${id}-record-explanation`, {
          text: 'Review the retrieved station, interval, raw measurements and provenance above. Confirmation authorizes a new host retrieval of that exact selection, which may have changed at the provider. Maximum interval: one day. The host validates every row before reconciliation. Separate read, record and entity grants are required. No other source can be recorded here.',
        }),
        createNode('Switch', `${id}-confirm`, {
          checked: false,
          children:
            'I confirm this retrieved NAWA selection and authorize its re-fetch and storage.',
        }),
        createNode('Button', `${id}-record`, {
          children: 'Record confirmed NAWA measurements',
          disabled: true,
        }),
        createNode('Text', `${id}-record-status`, { text: '' }),
        createNode('Text', `${id}-record-empty`, { text: '' }),
        createNode('Text', `${id}-record-selection-title`, {
          text: 'Last recording attempt used this selection; outcomes below belong to this attempt:',
        }),
        ...selection.nodes,
        {
          ...createNode('View', `${id}-outcomes`, { gap: 's' }, outcomes.nodes),
          repeat: {
            source: { capability: NAWA_RECORD, result: `${id}.recorded`, path: 'data.outcomes' },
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
                capability: NAWA_RECORD,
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
      ...createBinding(`${id}-record-empty`, 'Text', {
        props: {
          text: {
            kind: 'lookup',
            source: { capability: NAWA_RECORD, result: `${id}.recorded`, path: 'data.status' },
            cases: [{ key: 'missing', value: literal('No NAWA rows found. Recorded: 0.') }],
            fallback: literal('Confirmed reconciliation outcomes, if returned:'),
          },
        },
      }),
    },
  };
}
