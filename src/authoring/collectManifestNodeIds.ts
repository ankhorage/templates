import type { AppManifest } from '@ankhorage/contracts';

import { collectUiNodeIds } from './ui-node-mutation.js';

/*** Collect every node identity owned by a screen tree or retained by a data binding. */
export function collectManifestNodeIds(
  manifest: Pick<AppManifest, 'dataBindings' | 'screens'>,
): ReadonlySet<string> {
  return new Set([
    ...Object.values(manifest.screens).flatMap((screen) => collectUiNodeIds(screen.root)),
    ...Object.entries(manifest.dataBindings ?? {}).flatMap(([key, binding]) => [
      key,
      binding.componentId,
    ]),
  ]);
}
