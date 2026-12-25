import type { UiNode } from '@ankhorage/contracts';

/*** Create a semantic heading node whose size follows its hierarchy level. */
export function createHeadingNode(id: string, text: string, level: 1 | 2 | 3 = 2): UiNode {
  return { id, type: 'Heading', props: { text, level, size: `h${level}` } };
}
