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
import type {
  StructurePresentationVariant,
  StructureProjectionInput,
} from '@ankhorage/zora/structure-projection';

import type {
  AnkhAuthoringInputConfiguration,
  AnkhAuthoringInputContext,
  AnkhAuthoringMediaDraftContext,
  AnkhAuthoringScreenDraftContext,
} from '../types/ankh-authoring-inputs.js';
import type { AnkhAuthoringProjections } from '../types/ankh-authoring-projections.js';
import type {
  AnkhAuthoringMasterDetailContext,
  AnkhAuthoringMutationActions,
  AnkhAuthoringMutationCapabilities,
  AnkhAuthoringMutationContext,
  AnkhAuthoringOperationActionConfiguration,
  AnkhAuthoringOwnerGap,
  AnkhAuthoringRoute,
  AnkhAuthoringScreenBrowserPresentation,
  AnkhAuthoringScreens,
  AnkhAuthoringScreenSelection,
  AnkhAuthoringStructurePresentationVariants,
} from '../types/ankh-authoring.js';

import { createAnkhAuthoringInputs } from './createAnkhAuthoringInputs.js';
import { createAnkhAuthoringOperationActions } from './createAnkhAuthoringOperationActions.js';
import { createAnkhAuthoringRoutes } from './createAnkhAuthoringRoutes.js';
import { createAnkhAuthoringScreens } from './createAnkhAuthoringScreens.js';
import { createAnkhMediaPoolInputs } from './createAnkhMediaPoolInputs.js';
import { createAnkhMediaPoolProjection } from './createAnkhMediaPoolProjection.js';
import { createAnkhScreenBrowser } from './createAnkhScreenBrowser.js';
import { createAnkhScreenCreationInputs } from './createAnkhScreenCreationInputs.js';
import { createMasterDetailProjection } from './createMasterDetailProjection.js';
import { materializeScreenRequirements } from './materializeScreenRequirements.js';
import { optionalProjectionBindings } from './optionalProjectionBindings.js';
import { projectAnkhAuthoringStructure } from './projectAnkhAuthoringStructure.js';
import { projectAnkhAuthoringTheme } from './projectAnkhAuthoringTheme.js';

export interface CreateAnkhAuthoringConfigurationInput {
  readonly statePaths: {
    readonly theme: readonly string[];
    readonly componentDataBindingRegistry?: readonly string[];
    readonly masterDetail?: readonly string[];
    readonly screenMetadata?: readonly string[];
    readonly screenRegistry?: readonly string[];
    readonly screenRequirements?: readonly string[];
    readonly uiNode?: readonly string[];
  };
  readonly theme: ThemeConfig;
  /*** Canonical target and host draft inputs for the property and binding controls of `uiNode`. */
  readonly authoringInputs?: AnkhAuthoringInputContext;
  readonly componentDataBindingRegistry?: ComponentDataBindingRegistry;
  /*** Route-selected component recipe, as named by `listComponentRecipeDescriptors`. */
  readonly componentRecipeName?: string;
  readonly masterDetail?: AnkhAuthoringMasterDetailContext;
  /*** Host draft required for the URL registration controls of the media pool. */
  readonly mediaDraft?: AnkhAuthoringMediaDraftContext;
  /*** Actual owner-supplied manifest used to derive the media registry, references, and usage context. */
  readonly mediaManifest?: AppManifest;
  /***
   * URIs the host actually resolved for stored media, keyed by media id. They are only presented as
   * previews and never enter the manifest.
   */
  readonly mediaUris?: Readonly<Record<string, string>>;
  readonly mutationActions?: AnkhAuthoringMutationActions;
  readonly mutationCapabilities?: AnkhAuthoringMutationCapabilities;
  readonly mutationContext?: AnkhAuthoringMutationContext;
  /*** Screen browser layout from the `md` breakpoint; defaults to `content-rail`. */
  readonly screenBrowserPresentation?: AnkhAuthoringScreenBrowserPresentation;
  /*** Host draft required for the blank screen creation controls of the screen registry. */
  readonly screenDraft?: AnkhAuthoringScreenDraftContext;
  readonly screenMetadata?: ScreenMetadataSpec;
  readonly screenRegistry?: ScreenRegistry;
  readonly screenRequirements?: ScreenRequirements;
  /*** Host capability offered on each screen card of the screen browser. */
  readonly screenSelection?: AnkhAuthoringScreenSelection;
  /*** ZORA variants keyed by authoring surface and URI-encoded value path; `''` selects its root. */
  readonly structurePresentationVariants?: AnkhAuthoringStructurePresentationVariants;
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

type ProjectableValue =
  ComponentDataBindingRegistry | ScreenMetadataSpec | ScreenRequirements | ThemeConfig | UiNode;

/*** Compose the portable `/ankh` routes that Templates can truthfully project from supplied canonical state. */
export function createAnkhAuthoringConfiguration(
  input: CreateAnkhAuthoringConfigurationInput,
): AnkhAuthoringConfiguration {
  const projections = createProjections(input);
  const routeConfiguration = createRouteConfiguration(input, projections);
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
  const screenCreation = createAnkhScreenCreationInputs(input);
  return {
    authoringInputs: [...inputs.inputs, ...media.inputs, ...screenCreation.inputs],
    dataBindings: {
      ...projections.metadata?.bindings,
      ...projections.requirements?.bindings,
      ...projections.theme.bindings,
      ...themeColorBindings(projections),
      ...projections.themeTypography?.bindings,
      ...projections.themeSpacing?.bindings,
      ...projections.themeRadii?.bindings,
      ...projections.themeShadows?.bindings,
      ...optionalProjectionBindings(projections.componentRecipe),
      ...projections.screenRegistry?.bindings,
      ...projections.uiNode?.bindings,
      ...projections.componentDataBindingRegistry?.bindings,
      ...optionalProjectionBindings(projections.masterDetail),
      ...actionConfiguration.bindings,
      ...inputs.bindings,
      ...media.bindings,
      ...screenCreation.bindings,
    },
    manifestMutationCapabilities: manifestMutationCapabilities(input.mutationCapabilities),
    operationActions: actionConfiguration.operations,
    ...routeConfiguration,
    screens: createAnkhAuthoringScreens(projections, {
      bindings: [...inputs.bindingNodes, ...actionConfiguration.nodes.bindings],
      media: media.nodes,
      properties: [...inputs.propertyNodes, ...actionConfiguration.nodes.properties],
      screens: [...screenCreation.nodes, ...actionConfiguration.nodes.screens],
    }),
  };
}

/*** Report the storage gap until both storage operations have their capability and context. */
function createRouteConfiguration(
  input: CreateAnkhAuthoringConfigurationInput,
  projections: AnkhAuthoringProjections,
): ReturnType<typeof createAnkhAuthoringRoutes> {
  return createAnkhAuthoringRoutes({
    ...projections,
    mediaStorageOperations:
      input.mutationContext !== undefined &&
      input.mutationCapabilities?.mediaImport !== undefined &&
      input.mutationCapabilities.mediaReplace !== undefined,
  });
}

/*** Merge the bindings of both color modes and of an existing color configuration. */
function themeColorBindings(projections: AnkhAuthoringProjections): ComponentDataBindingRegistry {
  const [light, dark] = projections.themeColors;
  return { ...light.bindings, ...dark.bindings, ...projections.themeColorConfig?.bindings };
}

/*** Project every supplied Contracts root through the released ZORA projection. */
function createProjections(input: CreateAnkhAuthoringConfigurationInput): AnkhAuthoringProjections {
  const screenContext = projectScreenContext(input);
  const { componentRecipe, theme, themeSections } = projectAnkhAuthoringTheme(input);
  const screenRegistry =
    input.screenRegistry === undefined || input.statePaths.screenRegistry === undefined
      ? undefined
      : createAnkhScreenBrowser(input.screenRegistry, input);
  const uiNode = projectOptional('ui-node', input.uiNode, input.statePaths.uiNode, {
    presentation: { props: { readOnly: true } },
    presentationVariants: input.structurePresentationVariants?.uiNode,
  });
  const componentDataBindingRegistry = projectOptional(
    'component-data-binding-registry',
    input.componentDataBindingRegistry,
    input.statePaths.componentDataBindingRegistry,
    { presentationVariants: input.structurePresentationVariants?.componentDataBindingRegistry },
  );

  return {
    componentDataBindingRegistry,
    componentRecipe,
    masterDetail: createMasterDetailProjection(input),
    media:
      input.mediaManifest === undefined
        ? undefined
        : createAnkhMediaPoolProjection(input.mediaManifest, input.mediaUris),
    ...screenContext,
    screenRegistry,
    theme,
    themeColorConfig: themeSections.colorConfig,
    themeColors: themeSections.colors,
    themeRadii: themeSections.radii,
    themeShadows: themeSections.shadows,
    themeSpacing: themeSections.spacing,
    themeTypography: themeSections.typography,
    uiNode,
  };
}

/*** Project selected-screen context only when the host supplied both independent owner values and paths. */
function projectScreenContext(
  input: CreateAnkhAuthoringConfigurationInput,
): Pick<AnkhAuthoringProjections, 'metadata' | 'requirements'> {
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
        presentationVariants: input.structurePresentationVariants?.metadata,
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
        presentationVariants: input.structurePresentationVariants?.requirements,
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

/*** Expose only the operation-specific mutation authority the host explicitly supplied. */
function manifestMutationCapabilities(
  capabilities: AnkhAuthoringMutationCapabilities | undefined,
): readonly Capability['id'][] {
  if (capabilities === undefined) return [];
  return [
    capabilities.screenCreate,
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
    capabilities.mediaImport,
    capabilities.mediaReplace,
    capabilities.masterDetail,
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
    readonly presentationVariants?:
      Readonly<Record<string, StructurePresentationVariant>> | undefined;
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
    readonly presentationVariants?:
      Readonly<Record<string, StructurePresentationVariant>> | undefined;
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
    presentationVariants: options.presentationVariants,
    statePath,
    value,
  });
}
