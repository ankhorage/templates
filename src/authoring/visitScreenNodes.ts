import type { ScreenSpec, UiNode } from '@ankhorage/contracts';

import { visitUiNode } from './visitUiNode.js';

/*** Visit every manifest node of every registered screen with its diagnostic path. */
export function visitScreenNodes(
  screens: Readonly<Record<string, ScreenSpec>>,
  visitor: (node: UiNode, path: string) => void,
): void {
  for (const [screenId, screen] of Object.entries(screens)) {
    visitUiNode(screen.root, `screens.${screenId}.root`, visitor);
  }
}
