import type { BindingExpression } from '@ankhorage/contracts';

import type { RecordSection, ScreenPart } from '../types/dataExchange.js';
import { createBinding } from './createBinding.js';
import { createNode } from './createNode.js';
import { createSetStateAction } from './createSetStateAction.js';
import { literal } from './literal.js';
import { readState } from './readState.js';

interface RecordPickerInput {
  readonly id: string;
  readonly section: RecordSection;
  /** State path that receives the chosen record unchanged. */
  readonly path: string;
  /** Record field that names a row. */
  readonly labelField: string;
}

/*** Choose one loaded record; the whole row is kept so that no field is retyped later. */
export default function createRecordPicker(input: RecordPickerInput): ScreenPart {
  const { id, section, path, labelField } = input;
  const alias = `${id}-item`;
  const item: BindingExpression = { capability: `context.${alias}` };
  const choose = createNode('Button', `${id}-choose`, {
    children: '',
    variant: 'outline',
    size: 's',
  });
  return {
    nodes: [
      {
        ...createNode('View', id, { direction: 'row', wrap: 'wrap', gap: 's' }, [choose]),
        repeat: {
          source: { ...section.loader, path: 'data' },
          itemAlias: alias,
          keyPath: 'id',
          empty: [createNode('Text', `${id}-empty`, { text: 'Nothing to choose yet.' })],
        },
      },
      createNode('Text', `${id}-chosen`, { text: '', variant: 'bodySmall' }),
    ],
    dataBindings: {
      ...createBinding(`${id}-choose`, 'Button', {
        props: { children: { capability: `context.${alias}`, path: labelField } },
        events: { press: [createSetStateAction(path, item)] },
      }),
      ...createBinding(`${id}-chosen`, 'Text', {
        props: {
          text: {
            kind: 'string',
            parts: [literal('Chosen: '), readState(`${path}.${labelField}`, 'none')],
          },
        },
      }),
    },
  };
}
