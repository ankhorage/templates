import type { AppManifest, MediaAssetKind } from '@ankhorage/contracts';

import type { UrlMediaRegistrationResult } from '../types/manifest-authoring.js';

import { createMediaAssetId } from './createMediaAssetId.js';
import { createUrlMediaAsset } from './createUrlMediaAsset.js';
import { upsertMediaAsset } from './upsertMediaAsset.js';

/*** Register a credential-free URL as a new canonical media asset without replacing an existing entry. */
export function registerUrlMediaAsset(
  manifest: AppManifest,
  input: { readonly kind: MediaAssetKind; readonly name: string; readonly url: string },
): UrlMediaRegistrationResult {
  const id = createMediaAssetId(input.name, manifest.media?.assets);
  const created = createUrlMediaAsset({ ...input, id });
  if (!created.ok) return created;
  return { ok: true, asset: created.asset, manifest: upsertMediaAsset(manifest, created.asset) };
}
