import type { MediaAssetReference } from '@ankhorage/contracts';

/*** Create the canonical media-reference object for one media id. */
export function createMediaAssetReference(mediaId: string): MediaAssetReference {
  return { mediaId };
}
