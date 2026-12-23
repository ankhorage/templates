import type { StructureDescriptor } from '@ankhorage/structure';
import { ZORA_THEME_RECIPE_META } from '@ankhorage/zora/metadata';
import type { ZoraThemeRecipeFieldMeta, ZoraThemeRecipeMeta } from '@ankhorage/zora/metadata';

import type { ComponentRecipeDescriptor } from '../types/component-recipe-authoring.js';

/*** List the component recipes that the published ZORA theme recipe metadata declares. */
export function listComponentRecipeDescriptors(): readonly ComponentRecipeDescriptor[] {
  return Object.values(ZORA_THEME_RECIPE_META)
    .filter(({ kind }) => kind === 'component')
    .map(describeRecipe);
}

/*** Translate one owner recipe into its persisted structure and presentation. */
function describeRecipe(meta: ZoraThemeRecipeMeta): ComponentRecipeDescriptor {
  const fields = Object.entries(meta.fields);
  return {
    recipeName: meta.name,
    ...(meta.description === undefined ? {} : { description: meta.description }),
    structure: {
      kind: 'object',
      fields: Object.fromEntries(
        fields.map(([name, field]) => [name, { optional: true, value: fieldStructure(field) }]),
      ),
    },
    presentation: Object.fromEntries(
      fields.map(([name, field]) => [name, fieldPresentation(field)]),
    ),
    readOnlyFields: fields.filter(([, field]) => field.type === 'token').map(([name]) => name),
  };
}

/*** Keep choices closed to the owner's options; token values stay plain persisted strings. */
function fieldStructure(field: ZoraThemeRecipeFieldMeta): StructureDescriptor {
  if (field.type === 'choice') return { kind: 'enum', values: field.options };
  return { kind: 'scalar', type: field.type === 'boolean' ? 'boolean' : 'string' };
}

/*** Show the owner default as inherited text so it never needs to be persisted. */
function fieldPresentation(field: ZoraThemeRecipeFieldMeta) {
  return {
    label: field.label,
    ...(field.description === undefined ? {} : { description: field.description }),
    ...(field.default === undefined ? {} : { inherited: String(field.default) }),
    ...(field.type === 'token' ? { readOnly: true } : {}),
  };
}
