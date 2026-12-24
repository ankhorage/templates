import type { AppManifest, UiNode } from '@ankhorage/contracts';

import type {
  ManifestUiNodeAuthoringDiagnostic,
  ManifestUiNodeTreeMutationResult,
  MoveManifestUiNodeInput,
  ResolvedManifestUiNode,
} from '../types/manifest-authoring.js';

import { resolveManifestUiNode } from './resolve-manifest-ui-node.js';
import {
  insertUiNodeAt,
  readUiNodeList,
  removeUiNodeAt,
  type UiNodeListLocation,
  updateUiNode,
  updateUiNodeAt,
  writeUiNodeList,
} from './ui-node-lists.js';
import {
  acceptUiNodeMutation,
  collectUiNodeIds,
  findUiNodePosition,
  isInsertionIndex,
  readScreenRoot,
  rejectUiNodeMutation,
  type UiNodePosition,
  withScreenRoot,
} from './ui-node-mutation.js';
import { getPlacementDiagnostic } from './ui-node-placement.js';

interface UiNodeMove {
  readonly destination: ResolvedManifestUiNode;
  readonly location: UiNodeListLocation;
  readonly node: UiNode;
  readonly source: UiNodePosition;
}

/*** Immutably reorder or reparent one node within the ordered lists of its own screen. */
export function moveManifestUiNode(
  manifest: AppManifest,
  input: MoveManifestUiNodeInput,
): ManifestUiNodeTreeMutationResult {
  const resolution = resolveManifestUiNode(manifest, input.nodeId, input.screenId);
  if (resolution.status === 'rejected') return resolution;
  const { node, screenId } = resolution.resolved;
  const destination = resolveManifestUiNode(manifest, input.parentId, screenId);
  if (destination.status === 'rejected') return destination;

  const root = readScreenRoot(manifest, screenId);
  const source = findUiNodePosition(root, node.id);
  if (!source) return rejectUiNodeMutation(placement(node.id, 'A screen root cannot be moved.'));
  const location =
    input.slot === undefined
      ? ({ kind: 'children' } as const)
      : ({ kind: 'slot', slot: input.slot } as const);
  const move = { destination: destination.resolved, location, node, source };
  const diagnostic = getMoveDiagnostic(root, move);
  if (diagnostic) return rejectUiNodeMutation(diagnostic);

  const { length } = readDestinationList(move);
  if (!isInsertionIndex(input.index, length)) {
    return rejectUiNodeMutation({
      code: 'invalid-index',
      message: `Index ${input.index} is outside 0..${length}.`,
      nodeId: node.id,
    });
  }
  const moved = relocateUiNode(root, move, input.index);
  return acceptUiNodeMutation(manifest, withScreenRoot(manifest, screenId, moved), node.id);
}

/*** Read the destination list as it is once the moved node has left its current position. */
function readDestinationList({ destination, location, source }: UiNodeMove): readonly UiNode[] {
  const parent = destination.node;
  const detached =
    parent.id === source.parent.id
      ? writeUiNodeList(
          parent,
          source.location,
          removeUiNodeAt(readUiNodeList(parent, source.location), source.index),
        )
      : parent;
  return readUiNodeList(detached, location);
}

/*** Detach the node from its current list, then add it to the destination list. */
function relocateUiNode(
  root: UiNode,
  { destination, location, node, source }: UiNodeMove,
  index: number,
): UiNode {
  const detached = updateUiNodeAt(root, source.parentPath, (parent) =>
    writeUiNodeList(
      parent,
      source.location,
      removeUiNodeAt(readUiNodeList(parent, source.location), source.index),
    ),
  );
  return updateUiNode(detached, destination.node.id, (parent) =>
    writeUiNodeList(
      parent,
      location,
      insertUiNodeAt(readUiNodeList(parent, location), index, node),
    ),
  );
}

/*** Reject cycles, lost repeat context and unsupported component relationships. */
function getMoveDiagnostic(
  root: UiNode,
  { destination, location, node, source }: UiNodeMove,
): ManifestUiNodeAuthoringDiagnostic | undefined {
  const parent = destination.node;
  if (source.location.kind === 'empty')
    return placement(node.id, 'Repeat empty-state nodes cannot be moved.');
  if (collectUiNodeIds(node).includes(parent.id))
    return placement(node.id, 'A node cannot be moved into its own subtree.');
  const parentScope = findUiNodePosition(root, parent.id)?.repeatScope ?? [];
  const targetScope =
    parent.repeat && location.kind === 'children' ? [...parentScope, parent] : parentScope;
  const sameScope =
    targetScope.length === source.repeatScope.length &&
    targetScope.every((owner, index) => owner === source.repeatScope.at(index));
  if (!sameScope)
    return placement(node.id, 'A node cannot be moved into or out of a repeat item scope.');
  const isReorder =
    parent.id === source.parent.id &&
    location.kind === source.location.kind &&
    (location.kind !== 'slot' ||
      (source.location.kind === 'slot' && location.slot === source.location.slot));
  // A reorder keeps the existing relationship, so only a new relationship needs validation.
  return isReorder ? undefined : getPlacementDiagnostic(parent, location, node);
}

/*** Describe one unsupported placement. */
function placement(nodeId: string, message: string): ManifestUiNodeAuthoringDiagnostic {
  return { code: 'unsupported-placement', message, nodeId };
}
