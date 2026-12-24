import type { ComponentDataBindingRegistry, ThemeConfig, UiNode } from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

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
export function createThemeProjections(input: {
  readonly mutationCapability: Capability['id'] | undefined;
  readonly statePath: readonly string[];
  readonly theme: ThemeConfig;
  readonly project: (
    descriptorId: string,
    value: unknown,
    statePath: readonly string[],
    mutationCapability: Capability['id'] | undefined,
    pathPrefix: readonly string[],
    presentation?: StructureProjectionInput['presentation'],
  ) => Projection;
}): ThemeProjections {
  const project = (
    descriptorId: string,
    value: unknown,
    pathPrefix: readonly string[],
    presentation?: StructureProjectionInput['presentation'],
  ) =>
    input.project(
      descriptorId,
      value,
      [...input.statePath, ...pathPrefix],
      input.mutationCapability,
      pathPrefix,
      presentation,
    );
  return {
    colors: [
      project('ThemeModeConfig', input.theme.light, ['light']),
      project('ThemeModeConfig', input.theme.dark, ['dark']),
    ],
    colorConfig:
      input.theme.colors === undefined
        ? undefined
        : project(
            'ThemeColorConfig',
            input.theme.colors,
            ['colors'],
            createThemeColorPresentation(input.theme, ''),
          ),
    radii: projectOptionalToken('radii', input.theme.tokens?.radii, input, project),
    shadows: projectOptionalToken('shadows', input.theme.tokens?.shadows, input, project),
    spacing: projectOptionalToken('spacing', input.theme.tokens?.spacing, input, project),
    typography: projectOptionalToken('typography', input.theme.tokens?.typography, input, project),
  };
}

/*** Keep absent optional ThemeConfig token sections unavailable instead of constructing a placeholder. */
function projectOptionalToken(
  section: 'radii' | 'shadows' | 'spacing' | 'typography',
  value: unknown,
  input: Parameters<typeof createThemeProjections>[0],
  project: (descriptorId: string, value: unknown, pathPrefix: readonly string[]) => Projection,
): Projection | undefined {
  return value === undefined
    ? undefined
    : project(`ThemeGlobalTokenOverrides.${section}`, value, ['tokens', section]);
}
