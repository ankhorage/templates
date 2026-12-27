import type { ScreenPart } from '../types/dataExchange.js';
import { createBinding } from './createBinding.js';
import { createNode } from './createNode.js';
import { literal } from './literal.js';

/*** Show the Runtime's message when the latest action of the screen failed. */
export default function createOperationError(id: string): ScreenPart {
  return {
    nodes: [createNode('Text', id, { text: '', color: 'danger' })],
    dataBindings: createBinding(id, 'Text', {
      props: {
        text: {
          kind: 'fallback',
          value: { capability: 'runtime.eventOperation', path: 'errorMessage' },
          fallback: literal(''),
        },
      },
    }),
  };
}
