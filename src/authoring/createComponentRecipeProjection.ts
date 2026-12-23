import type {
  ComponentDataBindingRegistry,
  ThemeConfig,
  ThemeRecipeFieldOverrides,
  UiNode,
} from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';
import { readOwnProperty } from '@ankhorage/utility/object';
import { projectStructure } from '@ankhorage/zora/structure-projection';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

import type { ComponentRecipeDescriptor } from '../types/component-recipe-authoring.js';

import { isComponentRecipeFieldValue } from './isComponentRecipeFieldValue.js';
import { listComponentRecipeDescriptors } from './listComponentRecipeDescriptors.js';
import { toStructureValue } from './toStructureValue.js';

type ComponentRecipeProjection =
  | {
      readonly bindings: ComponentDataBindingRegistry;
      readonly node: UiNode;
      readonly readOnlyFields: readonly string[];
      readonly recipeName: string;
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

  const declared = declaredOverrides(input.theme, descriptor);
  const invalid = declared.find(
    ({ field, value }) => !isComponentRecipeFieldValue(field.value, value),
  );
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
    presentation: descriptor.presentation,
    statePath: [...input.themeStatePath, 'recipes', 'components', descriptor.recipeName],
    structure: descriptor.structure,
    value: toStructureValue(Object.fromEntries(declared.map(({ name, value }) => [name, value]))),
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
  };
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
