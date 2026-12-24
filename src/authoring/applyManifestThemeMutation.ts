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

import { applyComponentRecipeMutation } from './applyComponentRecipeMutation.js';
import { findRejectedColorReference } from './findRejectedColorReference.js';
import { isStructureMutation } from './isStructureMutation.js';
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

  if (input.mutation.path[0] === 'recipes') {
    const recipe = applyComponentRecipeMutation(theme, input.mutation);
    return recipe.ok
      ? parseTheme(manifest, input.themeId, recipe.theme)
      : reject(recipe.diagnostic.code, recipe.diagnostic.message);
  }

  const applied = applyMutation(THEME_STRUCTURE, structureValue(theme), input.mutation, {
    resolveReference: resolveThemeReference,
  });
  if (!applied.ok) return reject('structure-mutation-rejected', applied.diagnostic.message);

  return parseTheme(manifest, input.themeId, restoreRecipes(applied.value, theme));
}

/*** Accept a changed theme only when the manifest parses and no component color reference breaks. */
function parseTheme(
  manifest: AppManifest,
  themeId: string,
  theme: unknown,
): ApplyManifestThemeMutationResult {
  const parsed = parseAppManifest({
    ...manifest,
    themes: { ...manifest.themes, [themeId]: theme },
  });
  if (!parsed.ok) return reject('invalid-manifest', parsed.message);
  const broken = findRejectedColorReference(manifest, parsed.manifest);
  return broken === undefined
    ? { diagnostics: [], manifest: parsed.manifest, status: 'updated' }
    : reject('invalid-color-reference', broken);
}

/*** Retain only ThemeConfig fields that the published Contracts descriptor can resolve. */
function structureValue(theme: ThemeConfig) {
  const { recipes: _recipes, ...editableTheme } = theme;
  return toStructureValue(editableTheme);
}

/*** Restore recipe values unchanged because this mutation does not address them. */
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
  return undefined;
}

/*** Return one immutable rejection with the original manifest intentionally omitted. */
function reject(
  code: ManifestThemeMutationDiagnostic['code'],
  message: string,
): ApplyManifestThemeMutationResult {
  return { diagnostics: [{ code, message }], status: 'rejected' };
}
