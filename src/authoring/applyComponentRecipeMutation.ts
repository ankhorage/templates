import type { ThemeConfig, ThemeRecipeFieldOverrides } from '@ankhorage/contracts';
import type { StructureMutation } from '@ankhorage/structure';
import {
  isEmptyRecord,
  readOwnProperty,
  withoutOwnProperty,
  withOwnProperty,
} from '@ankhorage/utility/object';

import type { ManifestThemeMutationDiagnostic } from '../types/manifest-authoring.js';

import { isComponentRecipeFieldValue } from './isComponentRecipeFieldValue.js';
import { listComponentRecipeDescriptors } from './listComponentRecipeDescriptors.js';

type ComponentRecipeMutationResult =
  | { readonly diagnostic: ManifestThemeMutationDiagnostic; readonly ok: false }
  | { readonly ok: true; readonly theme: ThemeConfig };

/*** Set or unset one owner-declared component recipe field at `recipes/components/:name/:field`. */
export function applyComponentRecipeMutation(
  theme: ThemeConfig,
  mutation: StructureMutation,
): ComponentRecipeMutationResult {
  const target = editableField(theme, mutation.path);
  if (target === undefined || (mutation.kind !== 'set' && mutation.kind !== 'unset'))
    return reject('out-of-scope-mutation', 'Theme recipe mutation is not supported.');
  const { descriptor, field, fieldName } = target;

  const current = readOwnProperty<ThemeRecipeFieldOverrides>(
    theme.recipes?.components ?? {},
    descriptor.recipeName,
  );
  if (mutation.kind === 'unset') {
    if (current === undefined || !Object.hasOwn(current, fieldName))
      return reject('invalid-mutation', 'The theme recipe has no override to remove.');
    return accept(theme, descriptor.recipeName, withoutOwnProperty(current, fieldName));
  }
  if (!isComponentRecipeFieldValue(field.value, mutation.value))
    return reject('invalid-mutation', `Invalid value for ${descriptor.recipeName}.${fieldName}.`);
  return accept(
    theme,
    descriptor.recipeName,
    withOwnProperty(current ?? {}, fieldName, mutation.value),
  );
}

/*** Resolve a mutation path to an owner-declared field that its metadata and this theme make editable. */
function editableField(theme: ThemeConfig, path: readonly string[]) {
  const [, kind, recipeName, fieldName, ...rest] = path;
  if (kind !== 'components' || fieldName === undefined || rest.length > 0) return undefined;
  const descriptor = listComponentRecipeDescriptors(theme).find(
    (candidate) => candidate.recipeName === recipeName,
  );
  if (descriptor === undefined || descriptor.readOnlyFields.includes(fieldName)) return undefined;
  const field = readOwnProperty<(typeof descriptor.structure.fields)[string]>(
    descriptor.structure.fields,
    fieldName,
  );
  return field === undefined ? undefined : { descriptor, field, fieldName };
}

/*** Replace one component's overrides, dropping containers that the removal left empty. */
function accept(
  theme: ThemeConfig,
  recipeName: string,
  overrides: ThemeRecipeFieldOverrides,
): ComponentRecipeMutationResult {
  const { recipes: previous = {}, ...base } = theme;
  const { components: previousComponents = {}, ...otherRecipes } = previous;
  const components = isEmptyRecord({ ...overrides })
    ? withoutOwnProperty(previousComponents, recipeName)
    : withOwnProperty(previousComponents, recipeName, overrides);
  const recipes = isEmptyRecord({ ...components }) ? otherRecipes : { ...otherRecipes, components };
  return { ok: true, theme: isEmptyRecord({ ...recipes }) ? base : { ...base, recipes } };
}

/*** Return one immutable rejection. */
function reject(
  code: ManifestThemeMutationDiagnostic['code'],
  message: string,
): ComponentRecipeMutationResult {
  return { ok: false, diagnostic: { code, message } };
}
