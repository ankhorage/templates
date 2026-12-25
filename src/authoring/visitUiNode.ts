import type { UiNode } from '@ankhorage/contracts';

import { listUiNodeLists } from './ui-node-lists.js';

/*** Visit every manifest child branch, including named slots and repeat empty-state nodes. */
export function visitUiNode(
  node: UiNode,
  path: string,
  visitor: (node: UiNode, path: string) => void,
): void {
  visitor(node, path);
  listUiNodeLists(node).forEach(({ location, nodes }) => {
    const segment =
      location.kind === 'slot'
        ? `slots.${location.slot}`
        : location.kind === 'empty'
          ? 'repeat.empty'
          : 'children';
    nodes.forEach((child, index) => visitUiNode(child, `${path}.${segment}[${index}]`, visitor));
  });
}
