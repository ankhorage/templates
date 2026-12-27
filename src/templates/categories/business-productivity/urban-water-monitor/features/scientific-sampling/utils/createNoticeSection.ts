import { createHeadingNode } from '../../../../../../../internal/createHeadingNode.js';
import { createTextNode } from '../../../../../../../internal/createTextNode.js';
import type { ScienceSection } from '../types/sampling.js';

/*** Introduce a block with its heading and the limits a user has to know about. */
export default function createNoticeSection(
  id: string,
  title: string,
  notice: string,
): ScienceSection {
  return {
    nodes: [
      createHeadingNode(`uwm-${id}-heading`, title),
      createTextNode(`uwm-${id}-notice`, notice, 'bodySmall'),
    ],
  };
}
