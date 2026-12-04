import { type AppManifest, parseAppManifest } from '@ankhorage/contracts';

import type {
  ManifestUiNodeAuthoringDiagnostic,
  ResolvedManifestUiNode,
  ResolveManifestUiNodeResult,
} from '../types/manifest-authoring';
import { visitUiNode } from './component-validation';

/*** Resolve one unambiguous UI node from every canonical manifest screen branch. */
export function resolveManifestUiNode(
  manifest: AppManifest,
  nodeId: string,
): ResolveManifestUiNodeResult {
  const parsed = parseAppManifest(manifest);
  if (!parsed.ok) {
    return reject(nodeId, {
      code: 'invalid-manifest',
      message: parsed.message,
      nodeId,
    });
  }

  const matches = Object.entries(manifest.screens).flatMap(([screenId, screen]) => {
    const nodes: ResolvedManifestUiNode[] = [];
    visitUiNode(screen.root, `screens.${screenId}.root`, (node, path) => {
      if (node.id === nodeId) nodes.push({ node, path, screenId });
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

/*** Create the explicit rejected result returned by manifest-node authoring operations. */
function reject(
  nodeId: string,
  diagnostic: ManifestUiNodeAuthoringDiagnostic,
): ResolveManifestUiNodeResult {
  return { status: 'rejected', diagnostics: [{ ...diagnostic, nodeId }] };
}
