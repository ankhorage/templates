import {
  type AppManifest,
  parseAppManifest,
  STRUCTURE_DESCRIPTOR,
  type ThemeConfig,
} from '@ankhorage/contracts';
import {
  applyMutation,
  createStructureReferenceResolver,
  type StructureMutation,
} from '@ankhorage/structure';
import { isRecord } from '@ankhorage/utility/object';

import type {
  ApplyManifestThemeMutationInput,
  ApplyManifestThemeMutationResult,
  ManifestThemeMutationDiagnostic,
} from '../types/manifest-authoring.js';

import { toStructureValue } from './toStructureValue.js';

const THEME_STRUCTURE = STRUCTURE_DESCRIPTOR.descriptors.ThemeConfig.descriptor;
const resolveThemeReference = createStructureReferenceResolver(STRUCTURE_DESCRIPTOR);

/*** Apply one ZORA-emitted Structure mutation to a single manifest theme without changing registry identity. */
export function applyManifestThemeMutation(
  manifest: AppManifest,
  input: ApplyManifestThemeMutationInput,
): ApplyManifestThemeMutationResult {
  const theme = manifest.themes[input.themeId];
  if (theme === undefined)
    return reject('missing-theme', `Theme "${input.themeId}" does not exist.`);

  const scopeDiagnostic = mutationScopeDiagnostic(input.mutation);
  if (scopeDiagnostic !== undefined) return reject(scopeDiagnostic.code, scopeDiagnostic.message);

  const applied = applyMutation(THEME_STRUCTURE, structureValue(theme), input.mutation, {
    resolveReference: resolveThemeReference,
  });
  if (!applied.ok) return reject('structure-mutation-rejected', applied.diagnostic.message);

  const parsed = parseAppManifest({
    ...manifest,
    themes: {
      ...manifest.themes,
      [input.themeId]: restoreRecipes(applied.value, theme),
    },
  });
  return parsed.ok
    ? { diagnostics: [], manifest: parsed.manifest, status: 'updated' }
    : reject('invalid-manifest', parsed.message);
}

/*** Retain only ThemeConfig fields that the published descriptor can resolve without recipe-owner metadata. */
function structureValue(theme: ThemeConfig) {
  const { recipes: _recipes, ...editableTheme } = theme;
  return toStructureValue(editableTheme);
}

/*** Restore recipe values unchanged because their component and pattern schema remains outside this boundary. */
function restoreRecipes(value: ReturnType<typeof structureValue>, original: ThemeConfig) {
  if (original.recipes === undefined || !isRecord(value)) return value;
  return { ...value, recipes: original.recipes };
}

/*** Reject malformed ZORA payloads and paths that exceed the manifest theme mutation boundary. */
function mutationScopeDiagnostic(
  mutation: StructureMutation,
): ManifestThemeMutationDiagnostic | undefined {
  if (!isStructureMutation(mutation))
    return {
      code: 'invalid-mutation',
      message: 'Theme mutation is not a valid Structure mutation.',
    };
  const [section] = mutation.path;
  if (section === undefined)
    return {
      code: 'out-of-scope-mutation',
      message: 'Replacing a complete theme is not supported.',
    };
  if (section === 'id')
    return {
      code: 'identity-changing-mutation',
      message: 'Theme registry identity cannot be changed.',
    };
  return section === 'recipes'
    ? { code: 'out-of-scope-mutation', message: 'Theme recipe mutation is not supported.' }
    : undefined;
}

/*** Verify the resolved event payload shape before Structure evaluates its path or operation fields. */
function isStructureMutation(value: unknown): value is StructureMutation {
  if (!isRecord(value) || !Array.isArray(value.path) || !value.path.every(isPathSegment))
    return false;
  if (value.kind === 'set') return Object.hasOwn(value, 'value');
  if (value.kind === 'unset') return true;
  if (value.kind === 'rename-key')
    return typeof value.fromKey === 'string' && typeof value.toKey === 'string';
  return (
    value.kind === 'move-ordered-list-item' &&
    Array.isArray(value.expectedList) &&
    Number.isInteger(value.destinationIndex) &&
    Number.isInteger(value.sourceIndex)
  );
}

/*** Accept only string paths because Structure mutation paths are serialized ZORA event values. */
function isPathSegment(value: unknown): value is string {
  return typeof value === 'string';
}

/*** Return one immutable rejection with the original manifest intentionally omitted. */
function reject(
  code: ManifestThemeMutationDiagnostic['code'],
  message: string,
): ApplyManifestThemeMutationResult {
  return { diagnostics: [{ code, message }], status: 'rejected' };
}
