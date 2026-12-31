import type { UiNode } from '@ankhorage/contracts';

import createAcquisitionSignOutNode from './createAcquisitionSignOutNode.js';

/*** Create the AppBar of a detail route with its leading back action and sign-out. */
export default function createAcquisitionDetailAppBar(prefix: string, title: string): UiNode {
  return {
    id: `${prefix}-app-bar`,
    type: 'AppBar',
    props: { title, showBack: false },
    slots: { actions: [createAcquisitionSignOutNode(`${prefix}-sign-out`)] },
  };
}
