import type { UiNode } from '@ankhorage/contracts';

import createAcquisitionIconNode from './createAcquisitionIconNode.js';
import { createHeadingNode } from '../../../../internal/createHeadingNode.js';

/*** Create one detail section heading with its leading icon. */
export default function createAcquisitionSectionHeading(
  id: string,
  title: string,
  icon: string,
): UiNode {
  return {
    id,
    type: 'View',
    props: { direction: 'row', align: 'center', gap: 's' },
    children: [
      createAcquisitionIconNode(`${id}-icon`, icon),
      createHeadingNode(`${id}-title`, title, 3),
    ],
  };
}
