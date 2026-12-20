import type { AppManifest, ScreenSpec } from '@ankhorage/contracts';
import { withOwnProperty } from '@ankhorage/utility/object';

import type { ScreenAuthoringResult } from '../types/manifest-authoring.js';

/*** Immutably add or replace one screen registry entry using its Contracts-owned identity. */
export function upsertScreen<TManifest extends Pick<AppManifest, 'screens'>>(
  manifest: TManifest,
  screen: ScreenSpec,
): ScreenAuthoringResult<TManifest> {
  return {
    ok: true,
    manifest: {
      ...manifest,
      screens: withOwnProperty(manifest.screens, screen.id, screen),
    },
  };
}
