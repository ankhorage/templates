import type { UiNode } from '@ankhorage/contracts';
import { readOwnProperty } from '@ankhorage/utility/object';

/*** Address of one ordered child list owned by a manifest UI node. */
export type UiNodeListLocation =
  | { readonly kind: 'children' }
  | { readonly kind: 'empty' }
  | { readonly kind: 'slot'; readonly slot: string };

/*** One exact structural step from a node into one of its ordered child lists. */
export interface UiNodeStep {
  readonly index: number;
  readonly location: UiNodeListLocation;
}

export interface UiNodeList {
  readonly location: UiNodeListLocation;
  readonly nodes: readonly UiNode[];
}

/*** List every child branch of a node: default children, named slots and repeat empty state. */
export function listUiNodeLists(node: UiNode): readonly UiNodeList[] {
  const children: UiNodeList[] = node.children
    ? [{ location: { kind: 'children' }, nodes: node.children }]
    : [];
  const slots = Object.entries(node.slots ?? {}).map(([slot, nodes]): UiNodeList => ({
    location: { kind: 'slot', slot },
    nodes,
  }));
  const empty: UiNodeList[] = node.repeat?.empty
    ? [{ location: { kind: 'empty' }, nodes: node.repeat.empty }]
    : [];
  return [...children, ...slots, ...empty];
}

/*** Read one ordered child list, treating an absent list as empty. */
export function readUiNodeList(node: UiNode, location: UiNodeListLocation): readonly UiNode[] {
  if (location.kind === 'children') return node.children ?? [];
  if (location.kind === 'empty') return node.repeat?.empty ?? [];
  return (node.slots && readOwnProperty<UiNode[]>(node.slots, location.slot)) ?? [];
}

/*** Copy a node with one ordered child list replaced. */
export function writeUiNodeList(
  node: UiNode,
  location: UiNodeListLocation,
  nodes: readonly UiNode[],
): UiNode {
  if (location.kind === 'children') return { ...node, children: [...nodes] };
  if (location.kind === 'slot') {
    return { ...node, slots: { ...node.slots, [location.slot]: [...nodes] } };
  }
  return node.repeat ? { ...node, repeat: { ...node.repeat, empty: [...nodes] } } : node;
}

/*** Immutably update one node by identity, retaining every unrelated branch by reference. */
export function updateUiNode(
  node: UiNode,
  nodeId: string,
  update: (node: UiNode) => UiNode,
): UiNode {
  if (node.id === nodeId) return update(node);
  return listUiNodeLists(node).reduce((current, { location, nodes }) => {
    const updated = nodes.map((child) => updateUiNode(child, nodeId, update));
    return updated.every((child, index) => child === nodes.at(index))
      ? current
      : writeUiNodeList(current, location, updated);
  }, node);
}

/*** Immutably update the node at one structural path, regardless of repeated identities. */
export function updateUiNodeAt(
  node: UiNode,
  path: readonly UiNodeStep[],
  update: (node: UiNode) => UiNode,
): UiNode {
  const [step, ...rest] = path;
  if (!step) return update(node);
  const nodes = readUiNodeList(node, step.location).map((child, index) =>
    index === step.index ? updateUiNodeAt(child, rest, update) : child,
  );
  return writeUiNodeList(node, step.location, nodes);
}

/*** Copy a list with one node added at a position. */
export function insertUiNodeAt(
  nodes: readonly UiNode[],
  index: number,
  node: UiNode,
): readonly UiNode[] {
  return [...nodes.slice(0, index), node, ...nodes.slice(index)];
}

/*** Copy a list without the node at one position. */
export function removeUiNodeAt(nodes: readonly UiNode[], index: number): readonly UiNode[] {
  return [...nodes.slice(0, index), ...nodes.slice(index + 1)];
}
