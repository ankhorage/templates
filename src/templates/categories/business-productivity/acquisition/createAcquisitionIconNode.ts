import type { UiNode } from '@ankhorage/contracts';

/*** Create a decorative Ionicons glyph node for the Acquisition screens. */
export default function createAcquisitionIconNode(id: string, name: string): UiNode {
  return { id, type: 'Icon', props: { name, provider: 'Ionicons', size: 20, color: 'primary' } };
}
