import {
  type ComponentDataBindingRegistry,
  type ScreenMetadataSpec,
  type ScreenRegistry,
  type ScreenRequirements,
  STRUCTURE_DESCRIPTOR,
  type ThemeConfig,
  type UiNode,
} from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';
import { isRecord } from '@ankhorage/utility/object';
import { projectStructure } from '@ankhorage/zora/structure-projection';
import type { StructureProjectionInput } from '@ankhorage/zora/structure-projection';

import type {
  AnkhAuthoringMutationActions,
  AnkhAuthoringMutationCapabilities,
  AnkhAuthoringMutationContext,
  AnkhAuthoringOperationActionConfiguration,
  AnkhAuthoringOwnerGap,
  AnkhAuthoringRoute,
} from '../types/ankh-authoring.js';

import { createAnkhAuthoringOperationActions } from './createAnkhAuthoringOperationActions.js';
import { createAnkhAuthoringRoutes } from './createAnkhAuthoringRoutes.js';

export interface CreateAnkhAuthoringConfigurationInput {
  readonly screenMetadata: ScreenMetadataSpec;
  readonly screenRequirements: ScreenRequirements;
  readonly statePaths: {
    readonly screenMetadata: readonly string[];
    readonly screenRequirements: readonly string[];
    readonly theme: readonly string[];
    readonly componentDataBindingRegistry?: readonly string[];
    readonly screenRegistry?: readonly string[];
    readonly uiNode?: readonly string[];
  };
  readonly theme: ThemeConfig;
  readonly componentDataBindingRegistry?: ComponentDataBindingRegistry;
  readonly mutationActions?: AnkhAuthoringMutationActions;
  readonly mutationCapabilities?: AnkhAuthoringMutationCapabilities;
  readonly mutationContext?: AnkhAuthoringMutationContext;
  readonly screenRegistry?: ScreenRegistry;
  readonly uiNode?: UiNode;
}

export interface AnkhAuthoringConfiguration {
  readonly dataBindings: ComponentDataBindingRegistry;
  readonly manifestMutationCapabilities: readonly Capability['id'][];
  readonly operationActions: readonly AnkhAuthoringOperationActionConfiguration[];
  readonly ownerGaps: readonly AnkhAuthoringOwnerGap[];
  readonly routes: readonly AnkhAuthoringRoute[];
  readonly screens: Readonly<
    Partial<Record<'bindings' | 'properties' | 'screens', UiNode>> &
      Record<'screen-detail' | 'theme', UiNode>
  >;
}

interface Projection {
  readonly bindings: ComponentDataBindingRegistry;
  readonly node: UiNode;
}
interface Projections {
  readonly componentDataBindingRegistry: Projection | undefined;
  readonly metadata: Projection;
  readonly requirements: Projection;
  readonly screenRegistry: Projection | undefined;
  readonly theme: Projection;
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
  return {
    dataBindings: {
      ...projections.metadata.bindings,
      ...projections.requirements.bindings,
      ...projections.theme.bindings,
      ...projections.screenRegistry?.bindings,
      ...projections.uiNode?.bindings,
      ...projections.componentDataBindingRegistry?.bindings,
      ...actionConfiguration.bindings,
    },
    manifestMutationCapabilities: manifestMutationCapabilities(input.mutationCapabilities),
    operationActions: actionConfiguration.operations,
    ...routeConfiguration,
    screens: screens(projections, actionConfiguration.nodes),
  };
}

/*** Project every supplied Contracts root through the released ZORA projection. */
function createProjections(input: CreateAnkhAuthoringConfigurationInput): Projections {
  const metadata = project(
    'screen-metadata',
    input.screenMetadata,
    input.statePaths.screenMetadata,
    {
      mutationCapability: input.mutationCapabilities?.screenMetadata,
    },
  );
  const requirements = project(
    'screen-requirements',
    input.screenRequirements,
    input.statePaths.screenRequirements,
    {
      mutationCapability: input.mutationCapabilities?.screenRequirements,
    },
  );
  const theme = project('theme-config', input.theme, input.statePaths.theme, {
    mutationCapability: input.mutationCapabilities?.theme,
  });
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

  return { componentDataBindingRegistry, metadata, requirements, screenRegistry, theme, uiNode };
}

/*** Place owner-projected regions in the authoring screens that own their presentation. */
function screens(
  projections: Projections,
  actions: Readonly<Record<'bindings' | 'properties' | 'screens', readonly UiNode[]>>,
): AnkhAuthoringConfiguration['screens'] {
  const { componentDataBindingRegistry, metadata, requirements, screenRegistry, theme, uiNode } =
    projections;
  return {
    ...(screenRegistry
      ? { screens: screen('ankh-screens', 'Screens', [screenRegistry.node, ...actions.screens]) }
      : {}),
    'screen-detail': screen('ankh-screen-detail', 'Screen details', [
      metadata.node,
      requirements.node,
    ]),
    theme: screen('ankh-theme', 'Theme', [theme.node]),
    ...(uiNode
      ? {
          properties: screen('ankh-properties', 'Properties', [uiNode.node, ...actions.properties]),
        }
      : {}),
    ...(componentDataBindingRegistry
      ? {
          bindings: screen('ankh-bindings', 'Bindings', [
            componentDataBindingRegistry.node,
            ...actions.bindings,
          ]),
        }
      : {}),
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
  ].filter((capability): capability is Capability['id'] => capability !== undefined);
}

/*** Project an optional owner value only when its Runtime state path is supplied with it. */
function projectOptional(
  root: keyof typeof STRUCTURE_DESCRIPTOR.roots,
  value: ComponentDataBindingRegistry | ScreenRegistry | UiNode | undefined,
  statePath: readonly string[] | undefined,
  options: {
    readonly presentation?: StructureProjectionInput['presentation'];
  } = {},
): undefined | { readonly bindings: ComponentDataBindingRegistry; readonly node: UiNode } {
  if (value === undefined || statePath === undefined) return undefined;
  return project(root, value, statePath, options);
}

/*** Project one Contracts-owned structure through ZORA without introducing a second authoring model. */
function project(
  root: keyof typeof STRUCTURE_DESCRIPTOR.roots,
  value:
    | ComponentDataBindingRegistry
    | ScreenMetadataSpec
    | ScreenRegistry
    | ScreenRequirements
    | ThemeConfig
    | UiNode,
  statePath: readonly string[],
  options: {
    readonly mutationCapability?: Capability['id'] | undefined;
    readonly presentation?: StructureProjectionInput['presentation'];
  } = {},
): { readonly bindings: ComponentDataBindingRegistry; readonly node: UiNode } {
  const descriptorId = Object.entries(STRUCTURE_DESCRIPTOR.roots).find(
    ([name]) => name === root,
  )?.[1];
  const definition = Object.values(STRUCTURE_DESCRIPTOR.descriptors).find(
    (candidate) => candidate.id === descriptorId,
  );
  if (!definition) throw new Error(`Contracts does not publish the structure root "${root}".`);
  const projection = projectStructure({
    idPrefix: `ankh-${root}`,
    mode: options.mutationCapability === undefined ? 'read' : 'edit',
    ...(options.mutationCapability === undefined
      ? {}
      : { mutationCapability: options.mutationCapability }),
    resolveReference: resolveContractReference,
    statePath,
    ...(options.presentation === undefined ? {} : { presentation: options.presentation }),
    structure: definition.descriptor,
    value: toStructureValue(value),
  });
  if (!projection.ok) {
    throw new Error(
      `ZORA cannot project the "${root}" structure: ${projection.diagnostics.map(({ message }) => message).join(' ')}`,
    );
  }
  return projection;
}

/*** Convert supplied Contracts values to the JSON-safe value shape accepted by the published Structure projection. */
function toStructureValue(value: unknown): StructureProjectionInput['value'] {
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return value;
  if (typeof value === 'number') {
    if (Number.isFinite(value)) return value;
    throw new Error('Structure projection accepts only finite numbers.');
  }
  if (Array.isArray(value)) return value.map(toStructureValue);
  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, toStructureValue(entry)]),
    );
  }
  throw new Error('Structure projection accepts only serializable Contracts values.');
}

/*** Resolve references within the published Contracts descriptor document for ZORA's canonical projection. */
function resolveContractReference(
  reference: Parameters<NonNullable<StructureProjectionInput['resolveReference']>>[0],
) {
  if (reference.packageName !== undefined && reference.packageName !== '@ankhorage/contracts') {
    return undefined;
  }
  return Object.values(STRUCTURE_DESCRIPTOR.descriptors).find(
    (definition) => definition.id === reference.id,
  )?.descriptor;
}

/*** Create a normal manifest UI root around one or more owner-projected regions. */
function screen(id: string, title: string, children: readonly UiNode[]): UiNode {
  return {
    id,
    type: 'Screen',
    children: [{ id: `${id}-title`, type: 'Heading', props: { text: title } }, ...children],
  };
}
