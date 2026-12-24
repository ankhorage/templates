import {
  type AppManifest,
  parseAppManifest,
  type ScreenSpec,
  type UiNode,
} from '@ankhorage/contracts';
import { readOwnProperty, withOwnProperty } from '@ankhorage/utility/object';

import type {
  ManifestUiNodeAuthoringDiagnostic,
  ManifestUiNodeTreeMutationResult,
} from '../types/manifest-authoring.js';

import { visitUiNode } from './component-validation.js';
import { findRejectedColorReference } from './findRejectedColorReference.js';
import { listUiNodeLists, type UiNodeListLocation, type UiNodeStep } from './ui-node-lists.js';

/*** Position of one non-root node, with the repeat item scopes that surround it. */
export interface UiNodePosition {
  readonly index: number;
  readonly location: UiNodeListLocation;
  readonly parent: UiNode;
  readonly parentPath: readonly UiNodeStep[];
  readonly repeatScope: readonly UiNode[];
}

/*** Find the exact structural position of a uniquely identified node below one screen root. */
export function findUiNodePosition(
  node: UiNode,
  nodeId: string,
  outerScope: readonly UiNode[] = [],
  parentPath: readonly UiNodeStep[] = [],
): UiNodePosition | undefined {
  for (const { location, nodes } of listUiNodeLists(node)) {
    // Only default children receive repeat item context; slots and empty states do not.
    const repeatScope =
      node.repeat && location.kind === 'children' ? [...outerScope, node] : outerScope;
    for (const [index, child] of nodes.entries()) {
      if (child.id === nodeId) return { index, location, parent: node, parentPath, repeatScope };
      const childPath = [...parentPath, { index, location }];
      const found = findUiNodePosition(child, nodeId, repeatScope, childPath);
      if (found) return found;
    }
  }
  return undefined;
}

/*** Collect the identities of one subtree in traversal order. */
export function collectUiNodeIds(node: UiNode): readonly string[] {
  const ids: string[] = [];
  visitUiNode(node, 'node', (current) => ids.push(current.id));
  return ids;
}

/*** Accept an index that addresses an existing position or the end of a list. */
export function isInsertionIndex(index: number, length: number): boolean {
  return Number.isInteger(index) && index >= 0 && index <= length;
}

/*** Read the root of a screen that node resolution has already established. */
export function readScreenRoot(manifest: AppManifest, screenId: string): UiNode {
  return readResolvedScreen(manifest, screenId).root;
}

/*** Copy the manifest with one screen root replaced. */
export function withScreenRoot(manifest: AppManifest, screenId: string, root: UiNode): AppManifest {
  const screen = readResolvedScreen(manifest, screenId);
  return { ...manifest, screens: withOwnProperty(manifest.screens, screenId, { ...screen, root }) };
}

/*** Read one resolved screen registry entry. */
function readResolvedScreen(manifest: AppManifest, screenId: string): ScreenSpec {
  const screen = readOwnProperty<ScreenSpec>(manifest.screens, screenId);
  if (!screen) throw new Error(`Resolved screen "${screenId}" is missing.`);
  return screen;
}

/*** Accept a mutated manifest only when Contracts validates it and no color reference breaks. */
export function acceptUiNodeMutation(
  previous: AppManifest,
  manifest: AppManifest,
  nodeId: string,
): ManifestUiNodeTreeMutationResult {
  const parsed = parseAppManifest(manifest);
  if (!parsed.ok) {
    return rejectUiNodeMutation({ code: 'invalid-manifest', message: parsed.message, nodeId });
  }
  const broken = findRejectedColorReference(previous, parsed.manifest);
  return broken === undefined
    ? { diagnostics: [], manifest: parsed.manifest, status: 'updated' }
    : rejectUiNodeMutation({ code: 'invalid-color-reference', message: broken, nodeId });
}

/*** Create the explicit rejected result shared by UI tree mutations. */
export function rejectUiNodeMutation(
  diagnostic: ManifestUiNodeAuthoringDiagnostic,
): ManifestUiNodeTreeMutationResult {
  return { diagnostics: [diagnostic], status: 'rejected' };
}
