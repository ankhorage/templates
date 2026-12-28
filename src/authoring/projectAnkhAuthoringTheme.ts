import { STRUCTURE_DESCRIPTOR, type ThemeConfig } from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

import type {
  AnkhAuthoringMutationCapabilities,
  AnkhAuthoringMutationContext,
  AnkhAuthoringStructurePresentationVariants,
} from '../types/ankh-authoring.js';

import { createComponentRecipeProjection } from './createComponentRecipeProjection.js';
import { createThemeColorPresentation } from './createThemeColorPresentation.js';
import { createThemeProjections } from './createThemeProjections.js';
import { projectAnkhAuthoringStructure } from './projectAnkhAuthoringStructure.js';

interface ThemeAuthoringInput {
  readonly statePaths: { readonly theme: readonly string[] };
  readonly theme: ThemeConfig;
  readonly componentRecipeName?: string;
  readonly mutationCapabilities?: AnkhAuthoringMutationCapabilities;
  readonly mutationContext?: AnkhAuthoringMutationContext;
  readonly structurePresentationVariants?: AnkhAuthoringStructurePresentationVariants;
}

/*** Project the Theme root, sections and selected recipe, editable only with host capability and context. */
export function projectAnkhAuthoringTheme(input: ThemeAuthoringInput): {
  readonly componentRecipe: ReturnType<typeof createComponentRecipeProjection> | undefined;
  readonly theme: ReturnType<typeof projectAnkhAuthoringStructure>;
  readonly themeSections: ReturnType<typeof createThemeProjections>;
} {
  const mutationCapability: Capability['id'] | undefined =
    input.mutationContext === undefined ? undefined : input.mutationCapabilities?.theme;
  const theme = projectThemeRoot(input, mutationCapability);
  const themeSections = createThemeProjections({
    mutationCapability,
    project: (
      descriptorId,
      value,
      statePath,
      sectionCapability,
      pathPrefix,
      presentation,
      variants,
    ) =>
      projectAnkhAuthoringStructure({
        descriptorId,
        presentation,
        presentationVariants: variants,
        mutationCapability: sectionCapability,
        ...themeMutationContext(input, pathPrefix),
        statePath,
        value,
      }),
    statePath: input.statePaths.theme,
    theme: input.theme,
    variants: input.structurePresentationVariants,
  });
  const componentRecipe = projectSelectedRecipe(input, mutationCapability);
  return { componentRecipe, theme, themeSections };
}

/*** Project the Theme root with Templates-owned identity and recipe restrictions. */
function projectThemeRoot(
  input: ThemeAuthoringInput,
  mutationCapability: Capability['id'] | undefined,
): ReturnType<typeof projectAnkhAuthoringStructure> {
  // Recipe values have no Contracts descriptor; the component recipe screens own them.
  const { recipes, ...themeRoot } = input.theme;
  return projectAnkhAuthoringStructure({
    descriptorId: STRUCTURE_DESCRIPTOR.roots['theme-config'],
    idPrefix: 'ankh-theme-config',
    mutationCapability,
    ...themeMutationContext(input, []),
    presentation: {
      ...createThemeColorPresentation(input.theme, 'colors/'),
      id: { readOnly: true },
      recipes: {
        readOnly: true,
        ...(recipes === undefined ? {} : { inherited: 'Edited per component' }),
      },
    },
    presentationVariants: input.structurePresentationVariants?.theme,
    statePath: input.statePaths.theme,
    value: themeRoot,
  });
}

/*** Project only the selected component recipe; its values have no Contracts descriptor. */
function projectSelectedRecipe(
  input: ThemeAuthoringInput,
  mutationCapability: Capability['id'] | undefined,
): ReturnType<typeof createComponentRecipeProjection> | undefined {
  if (input.componentRecipeName === undefined) return undefined;
  return createComponentRecipeProjection({
    mutationCapability,
    ...themeMutationContext(input, ['recipes', 'components', input.componentRecipeName]),
    recipeName: input.componentRecipeName,
    theme: input.theme,
    themeStatePath: input.statePaths.theme,
  });
}

/*** Attach canonical theme identity and the projection's ThemeConfig path to the host request context. */
function themeMutationContext(
  input: ThemeAuthoringInput,
  pathPrefix: readonly string[],
): Pick<StructureProjectionInput, 'mutationContext'> {
  if (input.mutationContext === undefined) return {};
  return {
    mutationContext: {
      ...input.mutationContext.input,
      pathPrefix: { kind: 'literal', value: pathPrefix },
      themeId: { kind: 'literal', value: input.theme.id },
    },
  };
}
