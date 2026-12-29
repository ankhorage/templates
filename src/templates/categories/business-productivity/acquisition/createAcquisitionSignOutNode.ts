import type { UiNode } from '@ankhorage/contracts';

/*** Create the AppBar control that ends the signed-in session. */
export default function createAcquisitionSignOutNode(id: string): UiNode {
  return { id, type: 'Button', props: { children: 'Sign out', variant: 'ghost' } };
}
