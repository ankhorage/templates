import type { AppManifest } from '@ankhorage/contracts';

import type {
  ManifestUiNodeTreeMutationResult,
  RemoveManifestUiNodeInput,
} from '../types/manifest-authoring.js';

import { resolveManifestUiNode } from './resolve-manifest-ui-node.js';
import {
  readUiNodeList,
  removeUiNodeAt,
  updateUiNodeAt,
  writeUiNodeList,
} from './ui-node-lists.js';
import {
  acceptUiNodeMutation,
  collectUiNodeIds,
  findUiNodePosition,
  readScreenRoot,
  rejectUiNodeMutation,
  withScreenRoot,
} from './ui-node-mutation.js';

/*** Immutably remove one non-root subtree together with the data bindings it alone owned. */
export function removeManifestUiNode(
  manifest: AppManifest,
  input: RemoveManifestUiNodeInput,
): ManifestUiNodeTreeMutationResult {
  const resolution = resolveManifestUiNode(manifest, input.nodeId, input.screenId);
  if (resolution.status === 'rejected') return resolution;
  const { node, path, screenId } = resolution.resolved;
  const root = readScreenRoot(manifest, screenId);
  const position = findUiNodePosition(root, node.id);
  if (!position) {
    return rejectUiNodeMutation({
      code: 'unsupported-placement',
      message: 'A screen root cannot be removed.',
      nodeId: node.id,
      path,
    });
  }
  const updated = updateUiNodeAt(root, position.parentPath, (parent) =>
    writeUiNodeList(
      parent,
      position.location,
      removeUiNodeAt(readUiNodeList(parent, position.location), position.index),
    ),
  );
  return acceptUiNodeMutation(
    manifest,
    withoutOrphanedBindings(withScreenRoot(manifest, screenId, updated), collectUiNodeIds(node)),
    node.id,
  );
}

/*** Drop bindings of removed identities that no remaining screen node still uses. */
function withoutOrphanedBindings(
  manifest: AppManifest,
  removedIds: readonly string[],
): AppManifest {
  if (!manifest.dataBindings) return manifest;
  const retained = new Set(
    Object.values(manifest.screens).flatMap((screen) => collectUiNodeIds(screen.root)),
  );
  const orphaned = new Set(removedIds.filter((id) => !retained.has(id)));
  const entries = Object.entries(manifest.dataBindings);
  const kept = entries.filter(([, binding]) => !orphaned.has(binding.componentId));
  return kept.length === entries.length
    ? manifest
    : { ...manifest, dataBindings: Object.fromEntries(kept) };
}
