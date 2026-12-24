import { STRUCTURE_DESCRIPTOR, type ThemeConfig } from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

import type {
  AnkhAuthoringMutationCapabilities,
  AnkhAuthoringMutationContext,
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
}

/*** Project the Theme root, sections and selected recipe, editable only with host capability and context. */
export function projectAnkhAuthoringTheme(input: ThemeAuthoringInput): {
  readonly componentRecipe: ReturnType<typeof createComponentRecipeProjection> | undefined;
  readonly theme: ReturnType<typeof projectAnkhAuthoringStructure>;
  readonly themeSections: ReturnType<typeof createThemeProjections>;
} {
  const mutationCapability: Capability['id'] | undefined =
    input.mutationContext === undefined ? undefined : input.mutationCapabilities?.theme;
  // Recipe values have no Contracts descriptor; the component recipe screens own them.
  const { recipes, ...themeRoot } = input.theme;
  const theme = projectAnkhAuthoringStructure({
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
    statePath: input.statePaths.theme,
    value: themeRoot,
  });
  const themeSections = createThemeProjections({
    mutationCapability,
    project: (descriptorId, value, statePath, sectionCapability, pathPrefix, presentation) =>
      projectAnkhAuthoringStructure({
        descriptorId,
        presentation,
        mutationCapability: sectionCapability,
        ...themeMutationContext(input, pathPrefix),
        statePath,
        value,
      }),
    statePath: input.statePaths.theme,
    theme: input.theme,
  });
  const componentRecipe =
    input.componentRecipeName === undefined
      ? undefined
      : createComponentRecipeProjection({
          mutationCapability,
          ...themeMutationContext(input, ['recipes', 'components', input.componentRecipeName]),
          recipeName: input.componentRecipeName,
          theme: input.theme,
          themeStatePath: input.statePaths.theme,
        });
  return { componentRecipe, theme, themeSections };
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
