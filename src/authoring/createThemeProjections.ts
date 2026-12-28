import type { ComponentDataBindingRegistry, ThemeConfig, UiNode } from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';
import type {
  StructurePresentationVariant,
  StructureProjectionInput,
} from '@ankhorage/zora/structure-projection';

import type { AnkhAuthoringStructurePresentationVariants } from '../types/ankh-authoring.js';

import { createThemeColorPresentation } from './createThemeColorPresentation.js';

interface Projection {
  readonly bindings: ComponentDataBindingRegistry;
  readonly node: UiNode;
}

export interface ThemeProjections {
  readonly colorConfig: Projection | undefined;
  readonly colors: readonly [Projection, Projection];
  readonly radii: Projection | undefined;
  readonly shadows: Projection | undefined;
  readonly spacing: Projection | undefined;
  readonly typography: Projection | undefined;
}

/*** Project present ThemeConfig sections through the caller's published-descriptor projection boundary. */
export function createThemeProjections(input: CreateThemeProjectionsInput): ThemeProjections {
  const project = (
    descriptorId: string,
    value: unknown,
    pathPrefix: readonly string[],
    presentation?: StructureProjectionInput['presentation'],
    variants?: Readonly<Record<string, StructurePresentationVariant>>,
  ) =>
    input.project(
      descriptorId,
      value,
      [...input.statePath, ...pathPrefix],
      input.mutationCapability,
      pathPrefix,
      presentation,
      variants,
    );
  return {
    colors: [
      project(
        'ThemeModeConfig',
        input.theme.light,
        ['light'],
        undefined,
        input.variants?.themeColors,
      ),
      project(
        'ThemeModeConfig',
        input.theme.dark,
        ['dark'],
        undefined,
        input.variants?.themeColors,
      ),
    ],
    colorConfig:
      input.theme.colors === undefined
        ? undefined
        : project(
            'ThemeColorConfig',
            input.theme.colors,
            ['colors'],
            createThemeColorPresentation(input.theme, ''),
            input.variants?.themeColorConfig,
          ),
    radii: projectOptionalToken('radii', input.theme.tokens?.radii, input, project),
    shadows: projectOptionalToken('shadows', input.theme.tokens?.shadows, input, project),
    spacing: projectOptionalToken('spacing', input.theme.tokens?.spacing, input, project),
    typography: projectOptionalToken('typography', input.theme.tokens?.typography, input, project),
  };
}

interface CreateThemeProjectionsInput {
  readonly mutationCapability: Capability['id'] | undefined;
  readonly statePath: readonly string[];
  readonly theme: ThemeConfig;
  readonly variants?: AnkhAuthoringStructurePresentationVariants | undefined;
  readonly project: (
    descriptorId: string,
    value: unknown,
    statePath: readonly string[],
    mutationCapability: Capability['id'] | undefined,
    pathPrefix: readonly string[],
    presentation?: StructureProjectionInput['presentation'],
    variants?: Readonly<Record<string, StructurePresentationVariant>>,
  ) => Projection;
}

/*** Keep absent optional ThemeConfig token sections unavailable instead of constructing a placeholder. */
function projectOptionalToken(
  section: 'radii' | 'shadows' | 'spacing' | 'typography',
  value: unknown,
  input: CreateThemeProjectionsInput,
  project: (
    descriptorId: string,
    value: unknown,
    pathPrefix: readonly string[],
    presentation?: StructureProjectionInput['presentation'],
    variants?: Readonly<Record<string, StructurePresentationVariant>>,
  ) => Projection,
): Projection | undefined {
  if (value === undefined) return undefined;
  const variants = Object.entries({
    radii: input.variants?.themeRadii,
    shadows: input.variants?.themeShadows,
    spacing: input.variants?.themeSpacing,
    typography: input.variants?.themeTypography,
  }).find(([name]) => name === section)?.[1];
  return project(
    `ThemeGlobalTokenOverrides.${section}`,
    value,
    ['tokens', section],
    undefined,
    variants,
  );
}
