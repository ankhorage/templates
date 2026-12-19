import {
  type ComponentDataBindingRegistry,
  type ScreenMetadataSpec,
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
  AnkhAuthoringMutationCapabilities,
  AnkhAuthoringOwnerGap,
  AnkhAuthoringRoute,
  AnkhAuthoringRouteId,
} from '../types/ankh-authoring.js';

export interface CreateAnkhAuthoringConfigurationInput {
  readonly screenMetadata: ScreenMetadataSpec;
  readonly screenRequirements: ScreenRequirements;
  readonly statePaths: {
    readonly screenMetadata: readonly string[];
    readonly screenRequirements: readonly string[];
    readonly theme: readonly string[];
  };
  readonly theme: ThemeConfig;
  readonly mutationCapabilities?: AnkhAuthoringMutationCapabilities;
}

export interface AnkhAuthoringConfiguration {
  readonly dataBindings: ComponentDataBindingRegistry;
  readonly ownerGaps: readonly AnkhAuthoringOwnerGap[];
  readonly routes: readonly AnkhAuthoringRoute[];
  readonly screens: Readonly<Record<'screen-detail' | 'theme', UiNode>>;
}

const ROUTES: readonly AnkhAuthoringRoute[] = [
  unavailable(
    'screens',
    '/ankh/screens',
    'Templates has no screen-collection descriptor or mutation capability.',
  ),
  { availability: 'manifest-ready', id: 'screen-detail', pathname: '/ankh/screens/:screenId' },
  unavailable(
    'media',
    '/ankh/media',
    'Templates has no media storage or import capability binding.',
  ),
  { availability: 'manifest-ready', id: 'theme', pathname: '/ankh/theme' },
  unavailable(
    'theme-colors',
    '/ankh/theme/colors',
    'Templates has no route-state selector for a theme section.',
  ),
  unavailable(
    'theme-typography',
    '/ankh/theme/typography',
    'Templates has no route-state selector for a theme section.',
  ),
  unavailable(
    'theme-spacing',
    '/ankh/theme/spacing',
    'Templates has no route-state selector for a theme section.',
  ),
  unavailable(
    'theme-radii',
    '/ankh/theme/radii',
    'Templates has no route-state selector for a theme section.',
  ),
  unavailable(
    'theme-shadows',
    '/ankh/theme/shadows',
    'Templates has no route-state selector for a theme section.',
  ),
  unavailable(
    'theme-component',
    '/ankh/theme/components/:componentName',
    'Templates has no component-recipe descriptor or route-state selector.',
  ),
  unavailable(
    'theme-pattern',
    '/ankh/theme/patterns/:patternName',
    'Templates has no pattern descriptor or route-state selector.',
  ),
  unavailable(
    'properties',
    '/ankh/properties/:nodeId',
    'Templates has no selected-node value and metadata state binding.',
  ),
  unavailable(
    'bindings',
    '/ankh/bindings/:nodeId',
    'Templates has no selected-node binding state or capability catalog binding.',
  ),
];

const OWNER_GAPS: readonly AnkhAuthoringOwnerGap[] = [
  {
    routeIds: ['screens'],
    summary:
      'A published screen-collection descriptor and authorized create, remove, and reorder mutation capability are required.',
  },
  {
    routeIds: ['media'],
    summary:
      'A published storage/import capability is required before media mutations can be rendered as actions.',
  },
  {
    routeIds: [
      'theme-colors',
      'theme-typography',
      'theme-spacing',
      'theme-radii',
      'theme-shadows',
      'theme-component',
      'theme-pattern',
    ],
    summary:
      'Navigator route parameters and owner-backed theme-section values are required for section-specific screens.',
  },
  {
    routeIds: ['properties', 'bindings'],
    summary:
      'A published selected-node state, component metadata projection, and authorized manifest mutation capability are required.',
  },
];

/*** Compose the portable `/ankh` routes that Templates can truthfully project from supplied canonical state. */
export function createAnkhAuthoringConfiguration(
  input: CreateAnkhAuthoringConfigurationInput,
): AnkhAuthoringConfiguration {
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

  return {
    dataBindings: { ...metadata.bindings, ...requirements.bindings, ...theme.bindings },
    ownerGaps: OWNER_GAPS,
    routes: ROUTES,
    screens: {
      'screen-detail': screen('ankh-screen-detail', 'Screen details', [
        metadata.node,
        requirements.node,
      ]),
      theme: screen('ankh-theme', 'Theme', [theme.node]),
    },
  };
}

/*** Project one Contracts-owned structure through ZORA without introducing a second authoring model. */
function project(
  root: keyof typeof STRUCTURE_DESCRIPTOR.roots,
  value: ScreenMetadataSpec | ScreenRequirements | ThemeConfig,
  statePath: readonly string[],
  options: { readonly mutationCapability: Capability['id'] | undefined },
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

/*** Record one route that remains unavailable until its responsible owner publishes the missing boundary. */
function unavailable(
  id: AnkhAuthoringRouteId,
  pathname: string,
  reason: string,
): AnkhAuthoringRoute {
  return { availability: 'unavailable', id, pathname, reason };
}
