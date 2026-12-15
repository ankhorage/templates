import type { AppManifest, ScreenMetadataSpec } from '@ankhorage/contracts';
import { readOwnProperty } from '@ankhorage/utility/object';

import type { ScreenAuthoringResult } from '../types/manifest-authoring.js';

/*** Immutably update one screen's metadata without changing its identity, UI tree, or requirements. */
export function updateScreenMetadata<TManifest extends Pick<AppManifest, 'screens'>>(
  manifest: TManifest,
  screenId: string,
  metadata: ScreenMetadataSpec,
): ScreenAuthoringResult<TManifest> {
  const screen = readOwnProperty<TManifest['screens'][string]>(manifest.screens, screenId);
  if (screen?.id !== screenId || metadata.id !== screenId) return { ok: false, manifest };
  const { title: _title, description: _description, ...withoutMetadata } = screen;
  const nextScreen = {
    ...withoutMetadata,
    id: metadata.id,
    name: metadata.name,
    ...(metadata.title === undefined ? {} : { title: metadata.title }),
    ...(metadata.description === undefined ? {} : { description: metadata.description }),
  };
  return {
    ok: true,
    manifest: { ...manifest, screens: { ...manifest.screens, [screenId]: nextScreen } },
  };
}
