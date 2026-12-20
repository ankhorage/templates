import type { AppManifest, AppNavigatorManifest } from '@ankhorage/contracts';
import { readOwnProperty, withoutOwnProperty } from '@ankhorage/utility/object';

import type { ScreenAuthoringResult } from '../types/manifest-authoring.js';

/*** Immutably remove one exact screen registry entry without treating the registry as ordered. */
export function removeScreen<TManifest extends AppManifest>(
  manifest: TManifest,
  screenId: string,
): ScreenAuthoringResult<TManifest> {
  const screen = readOwnProperty<TManifest['screens'][string]>(manifest.screens, screenId);
  if (screen?.id !== screenId || isScreenRoute(manifest.navigator, screenId)) {
    return { ok: false, manifest };
  }
  return {
    ok: true,
    manifest: {
      ...manifest,
      screens: withoutOwnProperty(manifest.screens, screenId),
    },
  };
}

/*** Check nested navigator routes before removing a screen that they still target. */
function isScreenRoute(navigator: AppNavigatorManifest, screenId: string): boolean {
  return navigator.routes.some(
    (route) =>
      route.screenId === screenId || (route.navigator && isScreenRoute(route.navigator, screenId)),
  );
}
