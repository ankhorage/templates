import type { ScreenSpec, UiNode } from '@ankhorage/contracts';

import { createNode } from './createNode.js';

/*** Create one scrollable, safe-area aware screen. */
export function createPage(
  input: { readonly id: string; readonly title: string; readonly description: string },
  children: readonly UiNode[],
): ScreenSpec {
  return {
    ...input,
    name: input.title,
    root: createNode(
      'Screen',
      `${input.id}-root`,
      { width: 'default', scroll: true, safeArea: ['top'] },
      children,
    ),
  };
}
