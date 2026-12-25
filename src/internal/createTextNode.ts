import type { UiNode } from '@ankhorage/contracts';

/*** Create body copy using the released Text manifest node. */
export function createTextNode(
  id: string,
  text: string,
  variant: 'body' | 'bodySmall' | 'lead' = 'body',
): UiNode {
  return { id, type: 'Text', props: { text, variant } };
}
