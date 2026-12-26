import type { AppManifest, MediaAsset, UiNode } from '@ankhorage/contracts';
import { readOwnProperty } from '@ankhorage/utility/object';

import { collectMediaAssetUsages } from './collectMediaAssetUsages.js';
import { createMediaAssetReference } from './createMediaAssetReference.js';
import { listMediaAssets } from './listMediaAssets.js';

interface MediaPoolRow {
  readonly id: string;
  readonly identity: string;
  readonly kind: string;
  readonly reference: string;
  readonly source: string;
  readonly usages: string;
}

interface MediaPoolExplorerItem {
  readonly id: string;
  readonly kind: 'audio' | 'document' | 'file' | 'image' | 'video';
  readonly name: string;
  readonly contentType?: string;
  readonly durationSeconds?: number;
  readonly height?: number;
  readonly sizeBytes?: number;
  readonly thumbnailUri?: string;
  readonly uri?: string;
  readonly width?: number;
}

/*** Project a supplied manifest's canonical media registry into the supported ZORA media-pool surfaces. */
export function createAnkhMediaPoolProjection(
  manifest: AppManifest,
  mediaUris: Readonly<Record<string, string>> = {},
): UiNode {
  const assets = listMediaAssets(manifest);
  const explorerAssets = assets.filter(isMediaExplorerAsset);
  return {
    id: 'ankh-media',
    type: 'Screen',
    children: [
      { id: 'ankh-media-title', type: 'Heading', props: { text: 'Media' } },
      {
        id: 'ankh-media-explorer',
        type: 'MediaExplorer',
        props: {
          emptyText: mediaExplorerEmptyText(assets, explorerAssets),
          items: explorerAssets.map((asset) => toExplorerItem(asset, mediaUris)),
          readOnly: true,
          selectionMode: 'single',
          showMetadata: true,
        },
      },
      {
        id: 'ankh-media-inventory',
        type: 'DataTable',
        props: {
          columns: [
            { accessor: 'identity', header: 'Asset', id: 'identity', minWidth: 180 },
            { accessor: 'kind', header: 'Type', id: 'kind', minWidth: 100 },
            { accessor: 'reference', header: 'Reference', id: 'reference', minWidth: 140 },
            { accessor: 'source', header: 'Source', id: 'source', minWidth: 180 },
            { accessor: 'usages', header: 'Usage', id: 'usages', minWidth: 220 },
          ],
          emptyDescription:
            'The supplied manifest declares an empty media registry. Media owner data is available, but there are no assets to present.',
          emptyTitle: 'No media assets',
          rowKey: 'id',
          rows: assets.map((asset) => toMediaPoolRow(manifest, asset)),
        },
      },
    ],
  };
}

/*** Map one canonical media asset to ZORA's portable explorer shape without resolving a storage source. */
function toExplorerItem(
  asset: MediaAsset,
  mediaUris: Readonly<Record<string, string>>,
): MediaPoolExplorerItem {
  const url = previewUri(asset, mediaUris);
  return {
    id: asset.id,
    kind: explorerKind(asset),
    name: `${asset.name} (${asset.id})`,
    ...(asset.contentType === undefined ? {} : { contentType: asset.contentType }),
    ...(asset.metadata?.durationMs === undefined
      ? {}
      : { durationSeconds: asset.metadata.durationMs / 1000 }),
    ...(asset.metadata?.height === undefined ? {} : { height: asset.metadata.height }),
    ...(asset.metadata?.sizeBytes === undefined ? {} : { sizeBytes: asset.metadata.sizeBytes }),
    ...(url === undefined ? {} : { uri: url }),
    ...(asset.kind === 'image' && url !== undefined ? { thumbnailUri: url } : {}),
    ...(asset.metadata?.width === undefined ? {} : { width: asset.metadata.width }),
  };
}

/*** Use the declared URL or the host-resolved URI of a stored asset; never derive one. */
function previewUri(
  asset: MediaAsset,
  mediaUris: Readonly<Record<string, string>>,
): string | undefined {
  switch (asset.source.kind) {
    case 'bundled':
      return undefined;
    case 'storage':
      return readOwnProperty(mediaUris, asset.id);
    case 'url':
      return asset.source.url;
  }
}

/*** Keep the ZORA media-only explorer contract explicit while retaining all canonical assets in the inventory. */
function isMediaExplorerAsset(asset: MediaAsset): boolean {
  return asset.kind === 'audio' || asset.kind === 'image' || asset.kind === 'video';
}

/*** Distinguish an empty registry from a non-empty registry with no media-explorer-compatible assets. */
function mediaExplorerEmptyText(
  assets: readonly MediaAsset[],
  explorerAssets: readonly MediaAsset[],
): string {
  if (assets.length === 0) return 'The manifest media registry is empty.';
  if (explorerAssets.length === 0)
    return 'No image, video, or audio assets are available for Media Explorer. All canonical assets remain listed in the inventory.';
  return 'No media assets are available.';
}

/*** Preserve every Templates media kind through the closest supported Explorer item kind. */
function explorerKind(asset: MediaAsset): MediaPoolExplorerItem['kind'] {
  return asset.kind === 'font' ? 'document' : asset.kind;
}

/*** Render all owner-authored identity, source, reference, and manifest-usage facts for one media row. */
function toMediaPoolRow(manifest: AppManifest, asset: MediaAsset): MediaPoolRow {
  const reference = createMediaAssetReference(asset.id);
  return {
    id: asset.id,
    identity: `${asset.name} (${asset.id})`,
    kind: asset.kind,
    reference: `mediaId: ${reference.mediaId}`,
    source: sourceLabel(asset),
    usages: usageLabel(collectMediaAssetUsages(manifest, asset.id)),
  };
}

/*** Describe the declared source without fabricating a resolvable URL for bundled or storage media. */
function sourceLabel(asset: MediaAsset): string {
  switch (asset.source.kind) {
    case 'bundled':
      return `Bundled: ${asset.source.path}`;
    case 'storage':
      return `Storage: ${asset.source.storageId ? `${asset.source.storageId}/` : ''}${asset.source.bucket}/${asset.source.path}`;
    case 'url':
      return `URL: ${asset.source.url}`;
  }
}

/*** Keep every canonical media-usage location visible in the inventory instead of collapsing it into a guessed status. */
function usageLabel(usages: ReturnType<typeof collectMediaAssetUsages>): string {
  if (usages.length === 0) return 'Not referenced';
  return usages
    .map((usage) =>
      usage.kind === 'node'
        ? `${usage.screenId}:${usage.nodeId}.${usage.propertyPath}`
        : `${usage.kind}:${usage.path}`,
    )
    .join(', ');
}
