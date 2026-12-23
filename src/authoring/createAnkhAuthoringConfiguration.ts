import {
  type AppManifest,
  type ComponentDataBindingRegistry,
  type ScreenMetadataSpec,
  type ScreenRegistry,
  type ScreenRequirements,
  STRUCTURE_DESCRIPTOR,
  type ThemeConfig,
  type UiNode,
} from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

import type {
  AnkhAuthoringInputConfiguration,
  AnkhAuthoringInputContext,
  AnkhAuthoringMediaDraftContext,
} from '../types/ankh-authoring-inputs.js';
import type {
  AnkhAuthoringMutationActions,
  AnkhAuthoringMutationCapabilities,
  AnkhAuthoringMutationContext,
  AnkhAuthoringOperationActionConfiguration,
  AnkhAuthoringOwnerGap,
  AnkhAuthoringRoute,
  AnkhAuthoringScreens,
} from '../types/ankh-authoring.js';

import { createAnkhAuthoringInputs } from './createAnkhAuthoringInputs.js';
import { createAnkhAuthoringOperationActions } from './createAnkhAuthoringOperationActions.js';
import { createAnkhAuthoringRoutes } from './createAnkhAuthoringRoutes.js';
import { createAnkhAuthoringScreens } from './createAnkhAuthoringScreens.js';
import { createAnkhMediaPoolInputs } from './createAnkhMediaPoolInputs.js';
import { createAnkhMediaPoolProjection } from './createAnkhMediaPoolProjection.js';
import { createThemeProjections } from './createThemeProjections.js';
import { materializeScreenRequirements } from './materializeScreenRequirements.js';
import { projectAnkhAuthoringStructure } from './projectAnkhAuthoringStructure.js';

export interface CreateAnkhAuthoringConfigurationInput {
  readonly statePaths: {
    readonly theme: readonly string[];
    readonly componentDataBindingRegistry?: readonly string[];
    readonly screenMetadata?: readonly string[];
    readonly screenRegistry?: readonly string[];
    readonly screenRequirements?: readonly string[];
    readonly uiNode?: readonly string[];
  };
  readonly theme: ThemeConfig;
  /*** Canonical target and host draft inputs for the property and binding controls of `uiNode`. */
  readonly authoringInputs?: AnkhAuthoringInputContext;
  readonly componentDataBindingRegistry?: ComponentDataBindingRegistry;
  /*** Host draft required for the URL registration controls of the media pool. */
  readonly mediaDraft?: AnkhAuthoringMediaDraftContext;
  /*** Actual owner-supplied manifest used to derive the media registry, references, and usage context. */
  readonly mediaManifest?: AppManifest;
  readonly mutationActions?: AnkhAuthoringMutationActions;
  readonly mutationCapabilities?: AnkhAuthoringMutationCapabilities;
  readonly mutationContext?: AnkhAuthoringMutationContext;
  readonly screenMetadata?: ScreenMetadataSpec;
  readonly screenRegistry?: ScreenRegistry;
  readonly screenRequirements?: ScreenRequirements;
  readonly uiNode?: UiNode;
}

export interface AnkhAuthoringConfiguration {
  readonly authoringInputs: readonly AnkhAuthoringInputConfiguration[];
  readonly dataBindings: ComponentDataBindingRegistry;
  readonly manifestMutationCapabilities: readonly Capability['id'][];
  readonly operationActions: readonly AnkhAuthoringOperationActionConfiguration[];
  readonly ownerGaps: readonly AnkhAuthoringOwnerGap[];
  readonly routes: readonly AnkhAuthoringRoute[];
  readonly screens: AnkhAuthoringScreens;
}

interface Projection {
  readonly bindings: ComponentDataBindingRegistry;
  readonly node: UiNode;
}
type ProjectableValue =
  | ComponentDataBindingRegistry
  | ScreenMetadataSpec
  | ScreenRegistry
  | ScreenRequirements
  | ThemeConfig
  | UiNode;
interface Projections {
  readonly componentDataBindingRegistry: Projection | undefined;
  readonly media: UiNode | undefined;
  readonly metadata: Projection | undefined;
  readonly requirements: Projection | undefined;
  readonly screenRegistry: Projection | undefined;
  readonly theme: Projection;
  readonly themeColors: readonly [Projection, Projection];
  readonly themeRadii: Projection | undefined;
  readonly themeShadows: Projection | undefined;
  readonly themeSpacing: Projection | undefined;
  readonly themeTypography: Projection | undefined;
  readonly uiNode: Projection | undefined;
}

/*** Compose the portable `/ankh` routes that Templates can truthfully project from supplied canonical state. */
export function createAnkhAuthoringConfiguration(
  input: CreateAnkhAuthoringConfigurationInput,
): AnkhAuthoringConfiguration {
  const projections = createProjections(input);
  const routeConfiguration = createAnkhAuthoringRoutes(projections);
  const actionConfiguration = createAnkhAuthoringOperationActions(input, {
    bindings: projections.componentDataBindingRegistry !== undefined,
    properties: projections.uiNode !== undefined,
    screens: projections.screenRegistry !== undefined,
  });
  const inputs = createAnkhAuthoringInputs(input, {
    bindings: projections.componentDataBindingRegistry !== undefined,
    properties: projections.uiNode !== undefined,
  });
  const media = createAnkhMediaPoolInputs(input);
  return {
    authoringInputs: [...inputs.inputs, ...media.inputs],
    dataBindings: {
      ...projections.metadata?.bindings,
      ...projections.requirements?.bindings,
      ...projections.theme.bindings,
      ...projections.themeColors[0].bindings,
      ...projections.themeColors[1].bindings,
      ...projections.themeTypography?.bindings,
      ...projections.themeSpacing?.bindings,
      ...projections.themeRadii?.bindings,
      ...projections.themeShadows?.bindings,
      ...projections.screenRegistry?.bindings,
      ...projections.uiNode?.bindings,
      ...projections.componentDataBindingRegistry?.bindings,
      ...actionConfiguration.bindings,
      ...inputs.bindings,
      ...media.bindings,
    },
    manifestMutationCapabilities: manifestMutationCapabilities(input.mutationCapabilities),
    operationActions: actionConfiguration.operations,
    ...routeConfiguration,
    screens: createAnkhAuthoringScreens(projections, {
      bindings: [...inputs.bindingNodes, ...actionConfiguration.nodes.bindings],
      media: media.nodes,
      properties: [...inputs.propertyNodes, ...actionConfiguration.nodes.properties],
      screens: actionConfiguration.nodes.screens,
    }),
  };
}

/*** Project every supplied Contracts root through the released ZORA projection. */
function createProjections(input: CreateAnkhAuthoringConfigurationInput): Projections {
  const screenContext = projectScreenContext(input);
  const { theme, themeSections } = projectTheme(input);
  const screenRegistry = projectOptional(
    'screen-registry',
    input.screenRegistry,
    input.statePaths.screenRegistry,
  );
  const uiNode = projectOptional('ui-node', input.uiNode, input.statePaths.uiNode, {
    presentation: { props: { readOnly: true } },
  });
  const componentDataBindingRegistry = projectOptional(
    'component-data-binding-registry',
    input.componentDataBindingRegistry,
    input.statePaths.componentDataBindingRegistry,
  );

  return {
    componentDataBindingRegistry,
    media:
      input.mediaManifest === undefined
        ? undefined
        : createAnkhMediaPoolProjection(input.mediaManifest),
    ...screenContext,
    screenRegistry,
    theme,
    themeColors: themeSections.colors,
    themeRadii: themeSections.radii,
    themeShadows: themeSections.shadows,
    themeSpacing: themeSections.spacing,
    themeTypography: themeSections.typography,
    uiNode,
  };
}

/*** Project the Theme root and sections, editable only with host capability and request context. */
function projectTheme(input: CreateAnkhAuthoringConfigurationInput) {
  const mutationCapability =
    input.mutationContext === undefined ? undefined : input.mutationCapabilities?.theme;
  const theme = project('theme-config', input.theme, input.statePaths.theme, {
    mutationCapability,
    mutationContext: themeMutationContext(input, []),
    presentation: { id: { readOnly: true }, recipes: { readOnly: true } },
  });
  const themeSections = createThemeProjections({
    mutationCapability,
    project: (descriptorId, value, statePath, sectionCapability, pathPrefix) =>
      projectAnkhAuthoringStructure({
        descriptorId,
        mutationCapability: sectionCapability,
        mutationContext: themeMutationContext(input, pathPrefix),
        statePath,
        value,
      }),
    statePath: input.statePaths.theme,
    theme: input.theme,
  });
  return { theme, themeSections };
}

/*** Project selected-screen context only when the host supplied both independent owner values and paths. */
function projectScreenContext(
  input: CreateAnkhAuthoringConfigurationInput,
): Pick<Projections, 'metadata' | 'requirements'> {
  const metadataContext = screenMutationContext(input, []);
  const requirementsContext = screenMutationContext(input, ['requires']);
  const metadataCapability = metadataContext && input.mutationCapabilities?.screenMetadata;
  const requirementsCapability =
    requirementsContext && input.mutationCapabilities?.screenRequirements;
  // Empty families are absent in the manifest; editable projections show them so members can be added.
  return {
    metadata: projectOptional(
      'screen-metadata',
      input.screenMetadata,
      input.statePaths.screenMetadata,
      {
        mutationCapability: metadataCapability,
        mutationContext: metadataContext,
        presentation: { id: { readOnly: true } },
      },
    ),
    requirements: projectOptional(
      'screen-requirements',
      requirementsCapability && input.screenRequirements
        ? materializeScreenRequirements(input.screenRequirements)
        : input.screenRequirements,
      input.statePaths.screenRequirements,
      {
        mutationCapability: requirementsCapability,
        mutationContext: requirementsContext,
      },
    ),
  };
}

/*** Attach immutable screen identity and the projection's ScreenSpec path to the host request context. */
function screenMutationContext(
  input: CreateAnkhAuthoringConfigurationInput,
  pathPrefix: readonly string[],
): StructureProjectionInput['mutationContext'] {
  if (input.mutationContext === undefined || input.screenMetadata === undefined) return undefined;
  return {
    ...input.mutationContext.input,
    pathPrefix: { kind: 'literal', value: pathPrefix },
    screenId: { kind: 'literal', value: input.screenMetadata.id },
  };
}

/*** Attach canonical theme identity and the projection's ThemeConfig path to the host request context. */
function themeMutationContext(
  input: CreateAnkhAuthoringConfigurationInput,
  pathPrefix: readonly string[],
): StructureProjectionInput['mutationContext'] {
  if (input.mutationContext === undefined) return undefined;
  return {
    ...input.mutationContext.input,
    pathPrefix: { kind: 'literal', value: pathPrefix },
    themeId: { kind: 'literal', value: input.theme.id },
  };
}

/*** Expose only the operation-specific mutation authority the host explicitly supplied. */
function manifestMutationCapabilities(
  capabilities: AnkhAuthoringMutationCapabilities | undefined,
): readonly Capability['id'][] {
  if (capabilities === undefined) return [];
  return [
    capabilities.screenUpsert,
    capabilities.screenRemove,
    capabilities.instancePropertyUpdate,
    capabilities.bindingPropUpsert,
    capabilities.bindingPropRemove,
    capabilities.bindingEventAppend,
    capabilities.bindingEventRemove,
    capabilities.bindingEventMove,
    capabilities.mediaUrlRegister,
    capabilities.mediaRemove,
  ].filter((capability): capability is Capability['id'] => capability !== undefined);
}

/*** Project an optional owner value only when its Runtime state path is supplied with it. */
function projectOptional(
  root: keyof typeof STRUCTURE_DESCRIPTOR.roots,
  value: ProjectableValue | undefined,
  statePath: readonly string[] | undefined,
  options: {
    readonly mutationCapability?: Capability['id'] | undefined;
    readonly mutationContext?: StructureProjectionInput['mutationContext'];
    readonly presentation?: StructureProjectionInput['presentation'];
  } = {},
): undefined | { readonly bindings: ComponentDataBindingRegistry; readonly node: UiNode } {
  if (value === undefined || statePath === undefined) return undefined;
  return project(root, value, statePath, options);
}

/*** Project one Contracts-owned structure through ZORA without introducing a second authoring model. */
function project(
  root: keyof typeof STRUCTURE_DESCRIPTOR.roots,
  value: ProjectableValue,
  statePath: readonly string[],
  options: {
    readonly mutationCapability?: Capability['id'] | undefined;
    readonly mutationContext?: StructureProjectionInput['mutationContext'];
    readonly presentation?: StructureProjectionInput['presentation'];
  } = {},
): { readonly bindings: ComponentDataBindingRegistry; readonly node: UiNode } {
  const descriptorId = Object.entries(STRUCTURE_DESCRIPTOR.roots).find(
    ([name]) => name === root,
  )?.[1];
  if (!descriptorId) throw new Error(`Contracts does not publish the structure root "${root}".`);
  return projectAnkhAuthoringStructure({
    descriptorId,
    idPrefix: `ankh-${root}`,
    mutationCapability: options.mutationCapability,
    ...(options.mutationContext === undefined ? {} : { mutationContext: options.mutationContext }),
    presentation: options.presentation,
    statePath,
    value,
  });
}
