import type { ComponentDataBindingRegistry, UiNode } from '@ankhorage/contracts';

import { createHeader } from './createHeader.js';
import { createNavigateAction } from './createNavigateAction.js';
import { createPressAction } from './createPressAction.js';

/*** Create a detail screen title row with a working way back to its parent route. */
export function createDetailHeader(
  screenId: string,
  title: string,
  parentRoute: string,
): { readonly node: UiNode; readonly bindings: ComponentDataBindingRegistry } {
  const back = createPressAction({
    type: 'IconButton',
    id: `${screenId}-back`,
    props: { iconName: 'arrow-back', label: 'Back', variant: 'ghost' },
    actions: [createNavigateAction(parentRoute)],
  });
  return { node: createHeader(screenId, title, back.node), bindings: back.bindings };
}
