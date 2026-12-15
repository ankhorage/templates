import type { MediaAssetKind } from '@ankhorage/contracts';
import { normalizeCredentialFreeHttpUrl } from '@ankhorage/utility/url';

import type { UrlMediaAssetResult } from '../types/manifest-authoring.js';

/*** Create a URL-backed media asset after validating and normalizing its credential-free HTTP URL. */
export function createUrlMediaAsset(args: {
  readonly id: string;
  readonly kind: MediaAssetKind;
  readonly name: string;
  readonly url: string;
}): UrlMediaAssetResult {
  const url = normalizeCredentialFreeHttpUrl(args.url);
  if (!url) return { ok: false, error: 'invalid-url' };
  return {
    ok: true,
    asset: {
      id: args.id,
      name: args.name.trim() || args.id,
      kind: args.kind,
      source: { kind: 'url', url },
    },
  };
}
