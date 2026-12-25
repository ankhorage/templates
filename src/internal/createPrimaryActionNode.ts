import type { UiNode } from '@ankhorage/contracts';

/*** Create a large solid action whose behavior stays owned by an explicit binding. */
export function createPrimaryActionNode(id: string, label: string): UiNode {
  return { id, type: 'Button', props: { children: label, variant: 'solid', size: 'l' } };
}
