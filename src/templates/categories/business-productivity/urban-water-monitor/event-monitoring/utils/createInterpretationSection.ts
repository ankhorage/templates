import type {
  ComponentDataBindingRegistry,
  ScreenDataLoaderDefinition,
  UiNode,
} from '@ankhorage/contracts';

import { createHeadingNode } from '../../../../../../internal/createHeadingNode.js';
import { createTextNode } from '../../../../../../internal/createTextNode.js';
import { UWM_EVENT_OPERATIONS } from '../constants/eventMonitoring.js';
import createActionButton from './createActionButton.js';
import createDraftFields from './createDraftFields.js';
import createRecordList from './createRecordList.js';
import describeFields from './describeFields.js';
import idOrNone from './idOrNone.js';
import loadRecords from './loadRecords.js';
import readDraft from './readDraft.js';
import recordField from './recordField.js';
import unlessFilled from './unlessFilled.js';
import writeDraft from './writeDraft.js';

const STATUS_OPTIONS = [
  { value: 'open', label: 'Open' },
  { value: 'supported', label: 'Supported' },
  { value: 'rejected', label: 'Rejected' },
] as const;

/*** Create the stored interpretations of an event and the forms that add or revise one. */
export default function createInterpretationSection(): {
  readonly loader: ScreenDataLoaderDefinition;
  readonly nodes: readonly UiNode[];
  readonly dataBindings: ComponentDataBindingRegistry;
} {
  const result = 'uwmEvents.hypotheses';
  const loader = loadRecords(UWM_EVENT_OPERATIONS.hypotheses, result, {
    // State, not the loader result, so the reload after saving resolves the same event.
    'filter[event_id]': idOrNone({ capability: 'state.uwmEvents', path: 'eventId' }),
  });
  const list = createRecordList({
    id: 'uwm-event-hypotheses',
    capability: UWM_EVENT_OPERATIONS.hypotheses,
    result,
    empty: 'No interpretation is stored for this event.',
    title: recordField('statement'),
    eyebrow: recordField('status'),
    description: describeFields([['Basis', 'basis']]),
    actions: [
      {
        id: 'uwm-event-revise',
        label: 'Revise',
        events: [writeDraft('revisionId', recordField('id'))],
      },
    ],
  });
  const fields = createDraftFields([
    {
      id: 'uwm-event-new-kind',
      draft: 'newKind',
      label: 'Interpretation of',
      options: [
        { value: 'source', label: 'Source' },
        { value: 'receptor', label: 'Receptor' },
      ],
    },
    { id: 'uwm-event-new-statement', draft: 'newStatement', placeholder: 'Interpretation' },
    { id: 'uwm-event-new-status', draft: 'newStatus', label: 'Status', options: STATUS_OPTIONS },
    { id: 'uwm-event-new-basis', draft: 'newBasis', placeholder: 'Evidence basis' },
  ]);
  const add = createActionButton(
    {
      id: 'uwm-event-new-save',
      label: 'Save interpretation',
      disabled: unlessFilled(['eventId', 'newKind', 'newStatement', 'newStatus', 'newBasis']),
    },
    [
      {
        target: {
          capability: UWM_EVENT_OPERATIONS.createHypothesis,
          input: {
            body: {
              kind: 'object',
              fields: {
                event_id: idOrNone(readDraft('eventId')),
                kind: readDraft('newKind'),
                statement: readDraft('newStatement'),
                status: readDraft('newStatus'),
                basis: readDraft('newBasis'),
              },
            },
          },
        },
      },
      { target: loader },
    ],
  );
  return {
    loader,
    nodes: [
      createHeadingNode('uwm-event-interpretation-title', 'Interpretation'),
      list.node,
      createTextNode(
        'uwm-event-new-note',
        'A new interpretation is your reading of the evidence, not a measurement. Every save adds one.',
        'bodySmall',
      ),
      ...fields.nodes,
      ...add.nodes,
      createTextNode(
        'uwm-event-revision-note',
        'Choose Revise, then state the new status and its basis. The cards show what is stored; if a change is missing there, it was not saved.',
        'bodySmall',
      ),
      {
        id: 'uwm-event-revision-status',
        type: 'Select',
        props: {
          label: 'Status',
          options: [...STATUS_OPTIONS],
          value: '',
        },
      },
      {
        id: 'uwm-event-revision-basis',
        type: 'TextInput',
        props: { placeholder: 'Evidence basis for this revision', value: '', multiline: true },
      },
      {
        id: 'uwm-event-revision-save',
        type: 'Button',
        props: { children: 'Save revision', variant: 'solid', size: 'l', disabled: true },
      },
    ],
    dataBindings: {
      ...list.dataBindings,
      ...fields.dataBindings,
      ...add.dataBindings,
      'uwm-event-revision-status': {
        componentId: 'uwm-event-revision-status',
        componentType: 'Select',
        props: { value: { value: readDraft('revisionStatus') } },
        events: {
          valueChange: [
            writeDraft('revisionStatus', {
              capability: 'select.valueChange',
              path: 'payload.value',
            }),
          ],
        },
      },
      'uwm-event-revision-basis': {
        componentId: 'uwm-event-revision-basis',
        componentType: 'TextInput',
        props: { value: { value: readDraft('revisionBasis') } },
        events: {
          changeText: [
            writeDraft('revisionBasis', {
              capability: 'textInput.changeText',
              path: 'payload.value',
            }),
          ],
        },
      },
      'uwm-event-revision-save': {
        componentId: 'uwm-event-revision-save',
        componentType: 'Button',
        props: {
          disabled: {
            value: unlessFilled(['revisionId', 'revisionStatus', 'revisionBasis']),
          },
        },
        events: {
          press: [
            {
              target: {
                capability: UWM_EVENT_OPERATIONS.reviseHypothesis,
                input: {
                  params: { kind: 'object', fields: { id: readDraft('revisionId') } },
                  body: {
                    kind: 'object',
                    fields: {
                      status: readDraft('revisionStatus'),
                      basis: readDraft('revisionBasis'),
                    },
                  },
                },
              },
            },
            { target: loader },
          ],
        },
      },
    },
  };
}
