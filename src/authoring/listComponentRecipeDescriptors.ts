import type { ThemeConfig } from '@ankhorage/contracts';
import type { StructureDescriptor } from '@ankhorage/structure';
import { readOwnProperty } from '@ankhorage/utility/object';
import { ZORA_THEME_RECIPE_META } from '@ankhorage/zora/metadata';
import type { ZoraThemeRecipeFieldMeta, ZoraThemeRecipeMeta } from '@ankhorage/zora/metadata';
import { compileZoraTheme } from '@ankhorage/zora/theme';

import type { ComponentRecipeDescriptor } from '../types/component-recipe-authoring.js';

import { createColorContract } from './createColorContract.js';
import { listThemeSwatchIds } from './listThemeSwatchIds.js';
import { resolveRecipeTokenOptions } from './resolveRecipeTokenOptions.js';

/***
 * List the component recipes that the published ZORA theme recipe metadata declares. Token fields
 * are editable only when a theme that ZORA can compile is given, because their selectable references
 * come from it.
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
  const swatchIds = theme ? listThemeSwatchIds(theme) : [];
  const { diagnostic, options: tokenOptions } = resolveTokenFields(fields, theme);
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
          { optional: true, value: fieldStructure(field, tokenOptions.get(name), swatchIds) },
        ]),
      ),
    },
    presentation: Object.assign(
      {},
      ...fields.map(([name, field]) => {
        const color = fieldColorContract(field, swatchIds)?.present(name) ?? {};
        const hint = fieldPresentation(
          field,
          readOnlyFields.includes(name),
          field.type === 'token' ? diagnostic : undefined,
        );
        return { ...color, [name]: { ...hint, ...readOwnProperty<object>(color, name) } };
      }),
    ) as ComponentRecipeDescriptor['presentation'],
    readOnlyFields,
    ...(diagnostic === undefined ? {} : { tokenDiagnostic: diagnostic }),
  };
}

/***
 * Map each token field that has selectable references in the compiled theme to those references, or
 * report why the theme could not be compiled.
 */
function resolveTokenFields(
  fields: readonly (readonly [string, ZoraThemeRecipeFieldMeta])[],
  theme: ThemeConfig | undefined,
): { readonly options: ReadonlyMap<string, readonly string[]>; readonly diagnostic?: string } {
  const tokenFields = fields.flatMap(([name, field]) =>
    field.type === 'token' ? [{ field, name }] : [],
  );
  if (theme === undefined || tokenFields.length === 0) return { options: new Map() };
  const compiled = compileTokenTheme(theme);
  if ('diagnostic' in compiled) return { diagnostic: compiled.diagnostic, options: new Map() };
  return {
    options: new Map(
      tokenFields.flatMap(({ field, name }) => {
        const options = resolveRecipeTokenOptions(compiled.surfaceTheme, field);
        return options === undefined ? [] : [[name, options] as const];
      }),
    ),
  };
}

/***
 * Compile the theme that token references come from. A theme its owners reject only makes token
 * fields unavailable, so their error is returned instead of failing every recipe field.
 */
function compileTokenTheme(theme: ThemeConfig) {
  try {
    // Token references do not differ between modes, so the light theme covers both.
    return { surfaceTheme: compileZoraTheme(theme).light.surfaceTheme };
  } catch (error) {
    if (error instanceof Error) return { diagnostic: error.message };
    throw error;
  }
}

/*** Close choices and resolved token fields to their options; other values stay plain strings. */
function fieldStructure(
  field: ZoraThemeRecipeFieldMeta,
  tokenOptions: readonly string[] | undefined,
  swatchIds: readonly string[],
): StructureDescriptor {
  const color = fieldColorContract(field, swatchIds);
  if (color) return color.structure;
  if (field.type === 'choice') return { kind: 'enum', values: field.options };
  if (tokenOptions !== undefined) return { kind: 'enum', values: tokenOptions };
  return { kind: 'scalar', type: field.type === 'boolean' ? 'boolean' : 'string' };
}

/*** Hold a color field to its published roles or a swatch reference of this theme. */
function fieldColorContract(field: ZoraThemeRecipeFieldMeta, swatchIds: readonly string[]) {
  return field.type === 'color'
    ? createColorContract({ roles: field.options, swatchReference: true }, swatchIds)
    : undefined;
}

/*** Show the owner default as inherited text so it never needs to be persisted. */
function fieldPresentation(
  field: ZoraThemeRecipeFieldMeta,
  readOnly: boolean,
  diagnostic: string | undefined,
) {
  return {
    label: field.label,
    ...(field.description === undefined ? {} : { description: field.description }),
    ...(field.default === undefined ? {} : { inherited: String(field.default) }),
    ...(readOnly ? { readOnly: true } : {}),
    ...(diagnostic === undefined
      ? {}
      : { helperText: `Token options are unavailable: ${diagnostic}` }),
  };
}
