import type { AppManifest } from '@ankhorage/contracts';

import { collectManifestNodeIds } from '../../../authoring/collectManifestNodeIds.js';
import { upsertScreen } from '../../../authoring/upsertScreen.js';
import type {
  CreateBlankScreenInput,
  CreateScreenResult,
} from '../../../types/component-authoring.js';

import { createBlankScreenSpec } from './createBlankScreenSpec.js';

/***
 * Add a blank screen to the screen registry without ever replacing an existing screen or claiming a
 * node identity that a screen tree or retained data binding already owns. Navigator routes and screen
 * ordering are not touched.
 */
export function createScreen<TManifest extends Pick<AppManifest, 'dataBindings' | 'screens'>>(
  manifest: TManifest,
  input: CreateBlankScreenInput,
): CreateScreenResult<TManifest> {
  const blank = createBlankScreenSpec(input);
  if (!blank.ok) return blank;
  if (Object.hasOwn(manifest.screens, input.id)) return { ok: false, reason: 'existing-screen-id' };
  if (collectManifestNodeIds(manifest).has(input.rootNodeId))
    return { ok: false, reason: 'existing-node-id' };
  return { ok: true, manifest: upsertScreen(manifest, blank.screen).manifest };
}
