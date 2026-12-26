import type { ComponentDataBindingRegistry, EventBinding, UiNode } from '@ankhorage/contracts';

import { createBinding } from './createBinding.js';
import { createNode } from './createNode.js';

/*** Create a pressable node together with the actions its press event runs. */
export function createPressAction(input: {
  readonly type: 'Button' | 'IconButton' | 'MediaCard' | 'Pressable';
  readonly id: string;
  readonly props: Readonly<Record<string, unknown>>;
  readonly actions: readonly EventBinding[];
  readonly children?: readonly UiNode[];
}): { readonly node: UiNode; readonly bindings: ComponentDataBindingRegistry } {
  const { type, id, props, actions, children } = input;
  return {
    node: createNode(type, id, props, children),
    bindings: createBinding(id, type, { events: { press: actions } }),
  };
}
