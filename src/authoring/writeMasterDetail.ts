import { type AppManifest, parseAppManifest } from '@ankhorage/contracts';
import type { MasterDetailRelationship } from '@ankhorage/contracts/navigator';
import { validateNavigatorManifest } from '@ankhorage/navigator';

import { findStackNavigator } from './findStackNavigator.js';
import { replaceMasterDetail } from './replaceMasterDetail.js';

const PLATFORMS = ['android', 'ios', 'web'] as const;

/***
 * Write or remove the relationship of one Stack. Contracts validates the resulting manifest and
 * Navigator validates that every platform can plan the relationship.
 */
export function writeMasterDetail(
  manifest: AppManifest,
  navigatorPath: readonly string[],
  masterDetail: MasterDetailRelationship | undefined,
): WriteMasterDetailResult {
  if (findStackNavigator(manifest.navigator, navigatorPath) === undefined)
    return { message: 'The navigator path addresses no Stack.', ok: false };
  const navigator = replaceMasterDetail(manifest.navigator, navigatorPath, masterDetail);
  const parsed = parseAppManifest({ ...manifest, navigator });
  if (!parsed.ok) return { message: parsed.message, ok: false };
  const messages = planningErrors(parsed.manifest);
  return messages.length === 0
    ? { manifest: parsed.manifest, ok: true }
    : { message: messages.join(' '), ok: false };
}

type WriteMasterDetailResult =
  | { readonly manifest: AppManifest; readonly ok: true }
  | { readonly message: string; readonly ok: false };

/*** Collect Navigator's master-detail errors; unrelated navigator findings stay with their owner. */
function planningErrors(manifest: AppManifest): readonly string[] {
  const messages = PLATFORMS.flatMap((platform) =>
    validateNavigatorManifest(manifest.navigator, { expoRouterVersion: '57.0.18', platform })
      .filter(({ path, severity }) => severity === 'error' && path.includes('/masterDetail'))
      .map(({ message }) => message),
  );
  return [...new Set(messages)];
}
