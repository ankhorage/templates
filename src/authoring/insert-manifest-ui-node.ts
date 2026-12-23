import { type AppManifest, parseAppManifest, type UiNode } from '@ankhorage/contracts';

import type {
  InsertManifestUiNodeInput,
  ManifestUiNodeTreeMutationResult,
} from '../types/manifest-authoring.js';

import { resolveManifestUiNode } from './resolve-manifest-ui-node.js';
import { insertUiNodeAt, readUiNodeList, updateUiNode, writeUiNodeList } from './ui-node-lists.js';
import {
  acceptUiNodeMutation,
  collectUiNodeIds,
  isInsertionIndex,
  readScreenRoot,
  rejectUiNodeMutation,
  withScreenRoot,
} from './ui-node-mutation.js';
import { getPlacementDiagnostic, getSubtreeDiagnostic } from './ui-node-placement.js';

/*** Immutably insert one explicitly supplied node, keeping every supplied identity. */
export function insertManifestUiNode(
  manifest: AppManifest,
  input: InsertManifestUiNodeInput,
): ManifestUiNodeTreeMutationResult {
  const resolution = resolveManifestUiNode(manifest, input.parentId, input.screenId);
  if (resolution.status === 'rejected') return resolution;

  const { node: parent, path, screenId } = resolution.resolved;
  const location =
    input.slot === undefined
      ? ({ kind: 'children' } as const)
      : ({ kind: 'slot', slot: input.slot } as const);
  const siblings = readUiNodeList(parent, location);
  if (!isInsertionIndex(input.index, siblings.length)) {
    return rejectUiNodeMutation({
      code: 'invalid-index',
      message: `Index ${input.index} is outside 0..${siblings.length}.`,
      nodeId: input.parentId,
      path,
    });
  }

  const node = structuredClone(input.node);
  const root = readScreenRoot(manifest, screenId);
  const inserted = withScreenRoot(
    manifest,
    screenId,
    updateUiNode(root, parent.id, (current) =>
      writeUiNodeList(current, location, insertUiNodeAt(siblings, input.index, node)),
    ),
  );
  // Validate the supplied node's shape before traversing its subtree.
  const parsed = parseAppManifest(inserted);
  if (!parsed.ok) {
    return rejectUiNodeMutation({
      code: 'invalid-manifest',
      message: parsed.message,
      nodeId: input.parentId,
      path,
    });
  }
  const diagnostic =
    getIdentityDiagnostic(manifest, node) ??
    getPlacementDiagnostic(parent, location, node) ??
    getSubtreeDiagnostic(node);
  return diagnostic ? rejectUiNodeMutation(diagnostic) : acceptUiNodeMutation(inserted, node.id);
}

/*** Reject identities already owned by a node or a retained binding anywhere in the manifest. */
function getIdentityDiagnostic(manifest: AppManifest, node: UiNode) {
  const taken = new Set([
    ...Object.values(manifest.screens).flatMap((screen) => collectUiNodeIds(screen.root)),
    ...Object.entries(manifest.dataBindings ?? {}).flatMap(([key, binding]) => [
      key,
      binding.componentId,
    ]),
  ]);
  const ids = collectUiNodeIds(node);
  const duplicate = ids.find((id, index) => taken.has(id) || ids.indexOf(id) !== index);
  return duplicate === undefined
    ? undefined
    : {
        code: 'duplicate-node-id' as const,
        message: `Node identity "${duplicate}" is already in use.`,
        nodeId: duplicate,
      };
}
