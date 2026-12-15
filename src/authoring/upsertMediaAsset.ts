import type { AppManifest, MediaAsset } from '@ankhorage/contracts';
import { withOwnProperty } from '@ankhorage/utility/object';

/*** Immutably insert or replace a keyed media asset in the manifest media registry. */
export function upsertMediaAsset(manifest: AppManifest, asset: MediaAsset): AppManifest {
  return {
    ...manifest,
    media: { assets: withOwnProperty(manifest.media?.assets ?? {}, asset.id, asset) },
  };
}
