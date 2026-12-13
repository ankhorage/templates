import { type AppManifest, parseAppManifest, type ScreenSpec } from '@ankhorage/contracts';

import type {
  ManifestUiNodeAuthoringDiagnostic,
  ResolvedManifestUiNode,
  ResolveManifestUiNodeResult,
} from '../types/manifest-authoring.js';

import { visitUiNode } from './component-validation.js';

/*** Resolve one unambiguous UI node, optionally within one explicit canonical manifest screen. */
export function resolveManifestUiNode(
  manifest: AppManifest,
  nodeId: string,
  screenId?: string,
): ResolveManifestUiNodeResult {
  const parsed = parseAppManifest(manifest);
  if (!parsed.ok) {
    return reject(nodeId, {
      code: 'invalid-manifest',
      message: parsed.message,
      nodeId,
    });
  }

  const screens = resolveScreens(manifest.screens, screenId);
  if (screens.length === 0 && screenId !== undefined) {
    return reject(nodeId, {
      code: 'missing-screen',
      message: `Screen "${screenId}" is missing or stale in this manifest.`,
      nodeId,
    });
  }
  const matches = screens.flatMap(([resolvedScreenId, screen]) => {
    const nodes: ResolvedManifestUiNode[] = [];
    visitUiNode(screen.root, `screens.${resolvedScreenId}.root`, (node, path) => {
      if (node.id === nodeId) nodes.push({ node, path, screenId: resolvedScreenId });
    });
    return nodes;
  });
  const [resolved] = matches;
  if (matches.length === 1 && resolved) {
    return { status: 'resolved', diagnostics: [], resolved };
  }
  if (matches.length === 0) {
    return reject(nodeId, {
      code: 'missing-node',
      message: `Node "${nodeId}" is missing or stale in this manifest.`,
      nodeId,
    });
  }
  return reject(nodeId, {
    code: 'ambiguous-node',
    message: `Node "${nodeId}" occurs ${matches.length} times in this manifest.`,
    nodeId,
  });
}

/*** Select canonical screen-registry entries by their validated registry key. */
function resolveScreens(
  screens: AppManifest['screens'],
  screenId: string | undefined,
): readonly (readonly [string, ScreenSpec])[] {
  const entries = Object.entries(screens);
  return screenId === undefined
    ? entries
    : entries.filter(([registryKey]) => registryKey === screenId);
}

/*** Create the explicit rejected result returned by manifest-node authoring operations. */
function reject(
  nodeId: string,
  diagnostic: ManifestUiNodeAuthoringDiagnostic,
): ResolveManifestUiNodeResult {
  return { status: 'rejected', diagnostics: [{ ...diagnostic, nodeId }] };
}
