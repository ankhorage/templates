import type { ScreenPart } from '../types/dataExchange.js';
import { createBinding } from './createBinding.js';
import { createNode } from './createNode.js';
import { createSetStateAction } from './createSetStateAction.js';
import { readState } from './readState.js';

/*** Create a labelled text input whose value is owned by application state. */
export default function createTextField(id: string, path: string, label: string): ScreenPart {
  return {
    nodes: [
      createNode('Text', `${id}-label`, { text: label, weight: 'semiBold' }),
      createNode('TextInput', id, { value: '' }),
    ],
    dataBindings: createBinding(id, 'TextInput', {
      props: { value: readState(path, '') },
      events: {
        changeText: [
          createSetStateAction(path, {
            capability: 'textInput.changeText',
            path: 'payload.value',
          }),
        ],
      },
    }),
  };
}
