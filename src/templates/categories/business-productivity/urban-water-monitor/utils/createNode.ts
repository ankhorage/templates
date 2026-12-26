import type { UiNode } from '@ankhorage/contracts';

/*** Create one portable manifest node; empty child lists are omitted. */
export function createNode(
  type: string,
  id: string,
  props: Readonly<Record<string, unknown>> = {},
  children: readonly UiNode[] = [],
): UiNode {
  return {
    id,
    type,
    props: { ...props },
    ...(children.length > 0 ? { children: [...children] } : {}),
  };
}
