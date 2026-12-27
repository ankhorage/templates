import { type AppManifest, isMediaAssetReference } from '@ankhorage/contracts';
import { walkNestedValues } from '@ankhorage/utility/object';

import type { MediaAssetUsage } from '../types/manifest-authoring.js';

import { visitUiNode } from './visitUiNode.js';

/*** Collect every media reference to one asset: node properties (including repeat empty states), data bindings (prop and event), the splash screen, and the navigator tree (branding logos and route icons). */
export function collectMediaAssetUsages(
  manifest: AppManifest,
  mediaId: string,
): readonly MediaAssetUsage[] {
  const usages: MediaAssetUsage[] = [];
  for (const [screenId, screen] of Object.entries(manifest.screens)) {
    visitUiNode(screen.root, `screens.${screenId}.root`, (node) => {
      for (const [propertyName, value] of Object.entries(node.props ?? {})) {
        for (const propertyPath of collectReferencePaths(value, propertyName, mediaId)) {
          usages.push({ kind: 'node', screenId, nodeId: node.id, propertyPath });
        }
      }
    });
  }
  for (const [componentId, binding] of Object.entries(manifest.dataBindings ?? {})) {
    for (const path of collectReferencePaths(binding, `dataBindings.${componentId}`, mediaId)) {
      usages.push({ kind: 'binding', componentId, path });
    }
  }
  for (const path of collectReferencePaths(manifest.splashScreen, 'splashScreen', mediaId)) {
    usages.push({ kind: 'splash-screen', path });
  }
  for (const path of collectReferencePaths(manifest.navigator, 'navigator', mediaId)) {
    usages.push({ kind: 'navigator', path });
  }
  return usages;
}

/*** Return the paths of all references to one media asset within an arbitrary serializable value. */
function collectReferencePaths(
  value: unknown,
  rootPath: string,
  mediaId: string,
): readonly string[] {
  const paths: string[] = [];
  walkNestedValues(
    value,
    (entry) => {
      if (isMediaAssetReference(entry.value) && entry.value.mediaId === mediaId) {
        paths.push(entry.path);
      }
    },
    rootPath,
  );
  return paths;
}
