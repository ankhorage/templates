import { type AppManifest, isMediaAssetReference } from '@ankhorage/contracts';
import { walkNestedValues } from '@ankhorage/utility/object';

import type { MediaAssetUsage } from '../types/manifest-authoring.js';

import { visitUiNode } from './component-validation.js';

/*** Collect every node-property usage of one media asset across all screens, including repeat empty states. */
export function collectMediaAssetUsages(
  manifest: AppManifest,
  mediaId: string,
): readonly MediaAssetUsage[] {
  const usages: MediaAssetUsage[] = [];
  for (const [screenId, screen] of Object.entries(manifest.screens)) {
    visitUiNode(screen.root, `screens.${screenId}.root`, (node) => {
      for (const [propertyName, value] of Object.entries(node.props ?? {})) {
        walkNestedValues(
          value,
          (entry) => {
            if (isMediaAssetReference(entry.value) && entry.value.mediaId === mediaId) {
              usages.push({ screenId, nodeId: node.id, propertyPath: entry.path });
            }
          },
          propertyName,
        );
      }
    });
  }
  return usages;
}
