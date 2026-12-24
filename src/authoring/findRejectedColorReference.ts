import { type AppManifest, findInvalidThemeColorReferences } from '@ankhorage/contracts';
import { ZORA_COMPONENT_META } from '@ankhorage/zora/metadata';

type ColorReferenceIssue = ReturnType<typeof findInvalidThemeColorReferences>[number];

/***
 * Describe the first component color reference that forbids a mutation: one the mutation breaks, or
 * one inside the written value. Unrelated references that were already invalid do not block it, so
 * an author can still repair them. Theme scopes and modes are applied by Contracts.
 */
export function findRejectedColorReference(
  previous: AppManifest,
  next: AppManifest,
  isWritten: (issue: ColorReferenceIssue) => boolean = () => false,
): string | undefined {
  const known = new Set(
    findInvalidThemeColorReferences(previous, ZORA_COMPONENT_META).map(identifyIssue),
  );
  const issue = findInvalidThemeColorReferences(next, ZORA_COMPONENT_META).find(
    (candidate) => isWritten(candidate) || !known.has(identifyIssue(candidate)),
  );
  return (
    issue &&
    `Color reference at "${issue.screenId}/${issue.nodeId}/${issue.path}" is not valid in the ${issue.mode} mode of theme "${issue.themeId}".`
  );
}

/*** Identify one reference position in one applicable theme mode. */
function identifyIssue({ mode, nodeId, path, reason, screenId, themeId }: ColorReferenceIssue) {
  return JSON.stringify([screenId, nodeId, path, themeId, mode, reason]);
}
