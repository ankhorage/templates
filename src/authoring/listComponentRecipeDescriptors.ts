import type { ThemeConfig } from '@ankhorage/contracts';
import type { StructureDescriptor } from '@ankhorage/structure';
import { ZORA_THEME_RECIPE_META } from '@ankhorage/zora/metadata';
import type { ZoraThemeRecipeFieldMeta, ZoraThemeRecipeMeta } from '@ankhorage/zora/metadata';
import { compileZoraTheme } from '@ankhorage/zora/theme';

import type { ComponentRecipeDescriptor } from '../types/component-recipe-authoring.js';

import { resolveRecipeTokenOptions } from './resolveRecipeTokenOptions.js';

/***
 * List the component recipes that the published ZORA theme recipe metadata declares. Token fields
 * are editable only when a theme is given, because their selectable references come from it.
 */
export function listComponentRecipeDescriptors(
  theme?: ThemeConfig,
): readonly ComponentRecipeDescriptor[] {
  return Object.values(ZORA_THEME_RECIPE_META)
    .filter(({ kind }) => kind === 'component')
    .map((meta) => describeRecipe(meta, theme));
}

/*** Translate one owner recipe into its persisted structure and presentation. */
function describeRecipe(
  meta: ZoraThemeRecipeMeta,
  theme: ThemeConfig | undefined,
): ComponentRecipeDescriptor {
  const fields = Object.entries(meta.fields);
  const tokenOptions = resolveTokenFields(fields, theme);
  const readOnlyFields = fields
    .filter(([name, field]) => field.type === 'token' && !tokenOptions.has(name))
    .map(([name]) => name);
  return {
    recipeName: meta.name,
    ...(meta.description === undefined ? {} : { description: meta.description }),
    structure: {
      kind: 'object',
      fields: Object.fromEntries(
        fields.map(([name, field]) => [
          name,
          { optional: true, value: fieldStructure(field, tokenOptions.get(name)) },
        ]),
      ),
    },
    presentation: Object.fromEntries(
      fields.map(([name, field]) => [
        name,
        fieldPresentation(field, readOnlyFields.includes(name)),
      ]),
    ),
    readOnlyFields,
  };
}

/*** Map each token field that has selectable references in the compiled theme to those references. */
function resolveTokenFields(
  fields: readonly (readonly [string, ZoraThemeRecipeFieldMeta])[],
  theme: ThemeConfig | undefined,
): ReadonlyMap<string, readonly string[]> {
  const tokenFields = fields.flatMap(([name, field]) =>
    field.type === 'token' ? [{ field, name }] : [],
  );
  if (theme === undefined || tokenFields.length === 0) return new Map();
  // Token references do not differ between modes, so the light theme covers both.
  const { surfaceTheme } = compileZoraTheme(theme).light;
  return new Map(
    tokenFields.flatMap(({ field, name }) => {
      const options = resolveRecipeTokenOptions(surfaceTheme, field);
      return options === undefined ? [] : [[name, options] as const];
    }),
  );
}

/*** Close choices and resolved token fields to their options; other values stay plain strings. */
function fieldStructure(
  field: ZoraThemeRecipeFieldMeta,
  tokenOptions: readonly string[] | undefined,
): StructureDescriptor {
  if (field.type === 'choice') return { kind: 'enum', values: field.options };
  if (tokenOptions !== undefined) return { kind: 'enum', values: tokenOptions };
  return { kind: 'scalar', type: field.type === 'boolean' ? 'boolean' : 'string' };
}

/*** Show the owner default as inherited text so it never needs to be persisted. */
function fieldPresentation(field: ZoraThemeRecipeFieldMeta, readOnly: boolean) {
  return {
    label: field.label,
    ...(field.description === undefined ? {} : { description: field.description }),
    ...(field.default === undefined ? {} : { inherited: String(field.default) }),
    ...(readOnly ? { readOnly: true } : {}),
  };
}
