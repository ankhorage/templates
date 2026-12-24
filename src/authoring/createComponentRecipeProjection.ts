import type {
  ComponentDataBindingRegistry,
  ThemeConfig,
  ThemeRecipeFieldOverrides,
  UiNode,
} from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';
import { readOwnProperty } from '@ankhorage/utility/object';
import { ZORA_THEME_RECIPE_META } from '@ankhorage/zora/metadata';
import type { ZoraThemeRecipeFieldMeta, ZoraThemeRecipeMeta } from '@ankhorage/zora/metadata';
import { projectStructure } from '@ankhorage/zora/structure-projection';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

import type { ComponentRecipeDescriptor } from '../types/component-recipe-authoring.js';

import { isComponentRecipeFieldValue } from './isComponentRecipeFieldValue.js';
import { listComponentRecipeDescriptors } from './listComponentRecipeDescriptors.js';
import { listThemeSwatchIds } from './listThemeSwatchIds.js';
import { resolveContractReference } from './resolveContractReference.js';
import { toStructureValue } from './toStructureValue.js';

type ComponentRecipeProjection =
  | {
      readonly bindings: ComponentDataBindingRegistry;
      readonly node: UiNode;
      readonly readOnlyFields: readonly string[];
      readonly recipeName: string;
      readonly tokenDiagnostic?: string;
    }
  | { readonly reason: string };

/*** Project the selected component recipe of one theme, or say why it cannot be projected. */
export function createComponentRecipeProjection(input: {
  readonly mutationCapability: Capability['id'] | undefined;
  readonly recipeName: string;
  readonly theme: ThemeConfig;
  readonly themeStatePath: readonly string[];
  readonly mutationContext?: StructureProjectionInput['mutationContext'];
}): ComponentRecipeProjection {
  const descriptor = listComponentRecipeDescriptors(input.theme).find(
    (candidate) => candidate.recipeName === input.recipeName,
  );
  if (descriptor === undefined)
    return { reason: `ZORA publishes no component recipe named "${input.recipeName}".` };

  const declared = declaredOverrides(input.theme, descriptor).map((override) => ({
    ...override,
    stale: findStaleToken(descriptor.recipeName, override),
  }));
  const invalid = findInvalidOverride(declared, listThemeSwatchIds(input.theme));
  if (invalid)
    return {
      reason: `The ${descriptor.recipeName}.${invalid.name} override does not match the published ZORA recipe metadata.`,
    };

  const { mutationCapability } = input;
  const projection = projectStructure({
    idPrefix: `ankh-theme-component-${descriptor.recipeName}`,
    mode: mutationCapability === undefined ? 'read' : 'edit',
    ...(mutationCapability === undefined ? {} : { mutationCapability }),
    ...(input.mutationContext === undefined ? {} : { mutationContext: input.mutationContext }),
    presentation: presentStaleTokens(descriptor, declared),
    resolveReference: resolveContractReference,
    statePath: [...input.themeStatePath, 'recipes', 'components', descriptor.recipeName],
    structure: descriptor.structure,
    value: projectableValue(declared),
  });
  if (!projection.ok) {
    throw new Error(
      `ZORA cannot project the "${descriptor.recipeName}" recipe: ${projection.diagnostics.map(({ message }) => message).join(' ')}`,
    );
  }
  return {
    bindings: projection.bindings,
    node: projection.node,
    readOnlyFields: descriptor.readOnlyFields,
    recipeName: descriptor.recipeName,
    ...(descriptor.tokenDiagnostic === undefined
      ? {}
      : { tokenDiagnostic: descriptor.tokenDiagnostic }),
  };
}

/*** Find a persisted value that the published field does not accept, apart from a stale token. */
function findInvalidOverride(
  declared: readonly (ReturnType<typeof declaredOverrides>[number] & {
    readonly stale: ReturnType<typeof findStaleToken>;
  })[],
  swatchIds: readonly string[],
) {
  return declared.find(
    ({ field, stale, value }) =>
      stale === undefined && !isComponentRecipeFieldValue(field.value, value, swatchIds),
  );
}

/***
 * Describe a string reference that a token field of this theme no longer offers, together with an
 * offered one to project it with. Any other value, valid or not, returns `undefined`.
 */
function findStaleToken(
  recipeName: string,
  { field, name, value }: ReturnType<typeof declaredOverrides>[number],
) {
  const meta = readOwnProperty<ZoraThemeRecipeMeta>(ZORA_THEME_RECIPE_META, recipeName);
  const fieldMeta = readOwnProperty<ZoraThemeRecipeFieldMeta>(meta?.fields ?? {}, name);
  if (fieldMeta?.type !== 'token' || field.value.kind !== 'enum') return undefined;
  if (typeof value !== 'string' || field.value.values.some((option) => option === value))
    return undefined;
  const replacement = field.value.values.find((option) => typeof option === 'string');
  return replacement === undefined ? undefined : { reference: value, replacement };
}

/***
 * ZORA validates the projected value but binds its controls to the state path, so a stand-in lets a
 * stale reference keep its Select and remove control while the theme and displayed state stay as is.
 */
function projectableValue(
  declared: readonly {
    readonly name: string;
    readonly stale: ReturnType<typeof findStaleToken>;
    readonly value: unknown;
  }[],
) {
  return toStructureValue(
    Object.fromEntries(
      declared.map(({ name, stale, value }) => [name, stale?.replacement ?? value]),
    ),
  );
}

/*** Tell the author which fields hold a stale reference and how to recover. */
function presentStaleTokens(
  descriptor: ComponentRecipeDescriptor,
  declared: readonly {
    readonly name: string;
    readonly stale: ReturnType<typeof findStaleToken>;
  }[],
): ComponentRecipeDescriptor['presentation'] {
  const hints = declared.flatMap(({ name, stale }) =>
    stale === undefined
      ? []
      : [
          [
            name,
            {
              ...readOwnProperty<ComponentRecipeDescriptor['presentation'][string]>(
                descriptor.presentation,
                name,
              ),
              helperText: `"${stale.reference}" is not a token of this theme. Choose another or remove the override.`,
            },
          ] as const,
        ],
  );
  return { ...descriptor.presentation, ...Object.fromEntries(hints) };
}

/*** Keep the overrides of declared fields; undeclared keys stay in the theme and are not projected. */
function declaredOverrides(theme: ThemeConfig, descriptor: ComponentRecipeDescriptor) {
  const overrides = readOwnProperty<ThemeRecipeFieldOverrides>(
    theme.recipes?.components ?? {},
    descriptor.recipeName,
  );
  return Object.entries(overrides ?? {}).flatMap(([name, value]) => {
    const field = readOwnProperty<(typeof descriptor.structure.fields)[string]>(
      descriptor.structure.fields,
      name,
    );
    return field ? [{ field, name, value }] : [];
  });
}
