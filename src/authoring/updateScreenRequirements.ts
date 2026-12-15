import type { AppManifest, ScreenRequirements } from '@ankhorage/contracts';
import { isEmptyRecord, readOwnProperty } from '@ankhorage/utility/object';

import type { ScreenAuthoringResult } from '../types/manifest-authoring.js';

/*** Immutably replace one screen's explicit requirements and omit empty requirement families. */
export function updateScreenRequirements<TManifest extends Pick<AppManifest, 'screens'>>(
  manifest: TManifest,
  screenId: string,
  requirements: ScreenRequirements | undefined,
): ScreenAuthoringResult<TManifest> {
  const screen = readOwnProperty<TManifest['screens'][string]>(manifest.screens, screenId);
  if (screen?.id !== screenId) return { ok: false, manifest };
  const { requires: _requires, ...withoutRequirements } = screen;
  const normalized = normalizeRequirements(requirements);
  const nextScreen = { ...withoutRequirements, ...(normalized ? { requires: normalized } : {}) };
  return {
    ok: true,
    manifest: { ...manifest, screens: { ...manifest.screens, [screenId]: nextScreen } },
  };
}

/*** Remove empty requirement families so the portable manifest stays canonical. */
function normalizeRequirements(
  requirements: ScreenRequirements | undefined,
): ScreenRequirements | undefined {
  const permissions =
    requirements?.permissions && !isEmptyRecord(requirements.permissions)
      ? requirements.permissions
      : undefined;
  const capabilities =
    requirements?.capabilities && !isEmptyRecord(requirements.capabilities)
      ? requirements.capabilities
      : undefined;
  return permissions || capabilities
    ? { ...(permissions ? { permissions } : {}), ...(capabilities ? { capabilities } : {}) }
    : undefined;
}
