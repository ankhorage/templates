import type { UiNode } from '@ankhorage/contracts';

import { createNode } from './createNode.js';

/*** Create the compact title row shared by the redesigned screens, with an optional action. */
export function createHeader(screenId: string, title: string, action?: UiNode): UiNode {
  return createNode(
    'View',
    `${screenId}-header`,
    { direction: 'row', align: 'center', justify: 'space-between', gap: 's' },
    [
      createNode('Heading', `${screenId}-title`, { text: title, level: 1, size: 'h3' }),
      ...(action ? [action] : []),
    ],
  );
}
