import type { ComponentDataBindingRegistry, UiNode } from '@ankhorage/contracts';

import { createBinding } from './createBinding.js';
import { createNode } from './createNode.js';
import { createSetStateAction } from './createSetStateAction.js';
import { readState } from './readState.js';

/*** Create a controlled selection node whose value is owned by application state. */
export function createControl(input: {
  readonly type: 'SegmentedControl' | 'Select';
  readonly id: string;
  readonly path: string;
  readonly initial: string;
  readonly props: Readonly<Record<string, unknown>>;
}): { readonly node: UiNode; readonly bindings: ComponentDataBindingRegistry } {
  const { type, id, path, initial, props } = input;
  const eventType = type === 'Select' ? 'select.valueChange' : 'segmentedControl.valueChange';
  return {
    node: createNode(type, id, { ...props, value: initial }),
    bindings: createBinding(id, type, {
      props: { value: readState(path, initial) },
      events: {
        valueChange: [createSetStateAction(path, { capability: eventType, path: 'payload.value' })],
      },
    }),
  };
}
