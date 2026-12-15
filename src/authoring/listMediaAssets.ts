import type { AppManifest, MediaAsset, MediaAssetKind } from '@ankhorage/contracts';
import { filterAndSort } from '@ankhorage/utility/array';

/*** List manifest media assets, optionally filtered by kind, sorted by name. */
export function listMediaAssets(
  manifest: AppManifest,
  mediaKinds?: readonly MediaAssetKind[],
): readonly MediaAsset[] {
  return filterAndSort(
    Object.values(manifest.media?.assets ?? {}),
    (asset) => !mediaKinds?.length || mediaKinds.includes(asset.kind),
    (left, right) => left.name.localeCompare(right.name),
  );
}
