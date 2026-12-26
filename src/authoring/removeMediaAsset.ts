import type { AppManifest } from '@ankhorage/contracts';
import { isEmptyRecord, readOwnProperty, withoutOwnProperty } from '@ankhorage/utility/object';

import type { MediaAssetRemovalResult } from '../types/manifest-authoring.js';

import { collectMediaAssetUsages } from './collectMediaAssetUsages.js';

/*** Remove an unused media asset; reject when it is missing or still referenced by a node property, data binding, splash screen, or navigator branding or icon. */
export function removeMediaAsset(manifest: AppManifest, mediaId: string): MediaAssetRemovalResult {
  const { media, ...withoutMedia } = manifest;
  if (!media || !readOwnProperty(media.assets, mediaId)) {
    return { ok: false, reason: 'not-found', usages: [] };
  }
  const usages = collectMediaAssetUsages(manifest, mediaId);
  if (usages.length > 0) return { ok: false, reason: 'in-use', usages };
  const assets = withoutOwnProperty(media.assets, mediaId);
  // An empty registry is omitted so the optional manifest section stays canonical.
  return {
    ok: true,
    manifest: isEmptyRecord(assets) ? withoutMedia : { ...manifest, media: { assets } },
  };
}
