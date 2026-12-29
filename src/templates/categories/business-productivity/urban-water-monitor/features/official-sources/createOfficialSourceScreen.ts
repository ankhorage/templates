import type { OfficialSourceOperation } from '../../types/officialSources.js';
import { createBinding } from '../../utils/createBinding.js';
import { createDetailHeader } from '../../utils/createDetailHeader.js';
import { createNode } from '../../utils/createNode.js';
import { createPage } from '../../utils/createPage.js';
import { createPressAction } from '../../utils/createPressAction.js';
import { createSetStateAction } from '../../utils/createSetStateAction.js';
import { literal } from '../../utils/literal.js';
import { SOURCE_RETRIEVE } from './constants/operations.js';
import { createSourceRecording } from './createSourceRecording.js';
import { createSourceFields } from './createSourceFields.js';
import { createSourceResultFields } from './createSourceResultFields.js';
import { createSourceResults } from './createSourceResults.js';
import { createSourceStatus } from './createSourceStatus.js';

/*** Bind one published operation to a bounded form and the existing Projects host transport. */
export function createOfficialSourceScreen(operation: OfficialSourceOperation) {
  const id = `official-${operation.source}-${operation.operation.replaceAll('.', '-')}`;
  const header = createDetailHeader(id, operation.title, '/data/official');
  const fields = createSourceFields(id, operation);
  const selection = createSourceResultFields(
    `${id}-selection`,
    'state.urbanWater',
    operation.fields,
    `${id}.selection.values.`,
  );
  const results = createSourceResults(id, operation);
  const recordable =
    (operation.source === 'bafu-nawa-trend' && operation.operation === 'measurements.list') ||
    (operation.source === 'bafu-hydrology' &&
      ['live', 'data_10min_mean'].includes(operation.operation)) ||
    (operation.source === 'meteoswiss-stac' && operation.operation === 'smn-readings') ||
    (operation.source === 'datalakes' && operation.operation === 'file.get-recent-json');
  const recording = recordable
    ? createSourceRecording(id, operation.source, operation.operation, operation.fields)
    : { nodes: [], dataBindings: {} };
  const retrieve = createPressAction({
    type: 'Button',
    id: `${id}-retrieve`,
    props: { children: 'Retrieve selected source data' },
    actions: [
      createSetStateAction(`${id}.confirmed`, literal(false)),
      createSetStateAction(`${id}.selection`, fields.body),
      {
        target: {
          capability: SOURCE_RETRIEVE,
          input: { body: fields.body },
          result: `${id}.retrieved`,
        },
      },
    ],
  });
  return {
    screen: createPage({ id, title: operation.title, description: operation.description }, [
      header.node,
      createNode('Text', `${id}-scope`, { text: operation.description }),
      ...fields.nodes,
      retrieve.node,
      createNode('Text', `${id}-status`, { text: 'Not requested.' }),
      createNode('Text', `${id}-selection-title`, {
        text: 'Last requested selection (editing the form does not change these results):',
      }),
      ...selection.nodes,
      ...results.nodes,
      ...recording.nodes,
    ]),
    dataBindings: {
      ...header.bindings,
      ...fields.dataBindings,
      ...retrieve.bindings,
      ...selection.dataBindings,
      ...results.dataBindings,
      ...recording.dataBindings,
      ...createBinding(`${id}-status`, 'Text', {
        props: { text: createSourceStatus(`${id}-retrieve`, false) },
      }),
    },
  };
}
