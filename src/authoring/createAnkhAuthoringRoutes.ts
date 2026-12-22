import type { UiNode } from '@ankhorage/contracts';

import type {
  AnkhAuthoringOwnerGap,
  AnkhAuthoringRoute,
  AnkhAuthoringRouteId,
} from '../types/ankh-authoring.js';

/*** Create the portable route catalogue and owner gaps from the values the host supplied. */
export function createAnkhAuthoringRoutes(input: {
  readonly componentDataBindingRegistry: undefined | { readonly node: UiNode };
  readonly media: UiNode | undefined;
  readonly metadata: undefined | { readonly node: UiNode };
  readonly requirements: undefined | { readonly node: UiNode };
  readonly screenRegistry: undefined | { readonly node: UiNode };
  readonly themeRadii: undefined | { readonly node: UiNode };
  readonly themeShadows: undefined | { readonly node: UiNode };
  readonly themeSpacing: undefined | { readonly node: UiNode };
  readonly themeTypography: undefined | { readonly node: UiNode };
  readonly uiNode: undefined | { readonly node: UiNode };
}): {
  readonly ownerGaps: readonly AnkhAuthoringOwnerGap[];
  readonly routes: readonly AnkhAuthoringRoute[];
} {
  return { ownerGaps: ownerGaps(input), routes: routes(input) };
}

const RECIPE_ROUTES: readonly AnkhAuthoringRoute[] = [
  unavailable(
    'theme-component',
    '/ankh/theme/components/:recipeName',
    'Templates has no component-recipe descriptor or route-state selector.',
  ),
  unavailable(
    'theme-pattern',
    '/ankh/theme/patterns/:recipeName',
    'Templates has no pattern descriptor or route-state selector.',
  ),
];

/*** Keep routes unavailable until the host supplies both the owner value and its Runtime state path. */
function routes(
  input: Parameters<typeof createAnkhAuthoringRoutes>[0],
): readonly AnkhAuthoringRoute[] {
  return [
    input.screenRegistry
      ? { availability: 'manifest-ready', id: 'screens', pathname: '/ankh/screens' }
      : unavailable(
          'screens',
          '/ankh/screens',
          'The owner has not supplied a screen registry value and Runtime state path.',
        ),
    screenDetailRoute(input),
    input.media
      ? { availability: 'manifest-ready', id: 'media', pathname: '/ankh/media' }
      : unavailable(
          'media',
          '/ankh/media',
          'The owner has not supplied a manifest for the media inventory and usage context.',
        ),
    { availability: 'manifest-ready', id: 'theme', pathname: '/ankh/theme' },
    { availability: 'manifest-ready', id: 'theme-colors', pathname: '/ankh/theme/colors' },
    themeSectionRoute(
      input.themeTypography,
      'theme-typography',
      '/ankh/theme/typography',
      'typography',
    ),
    themeSectionRoute(input.themeSpacing, 'theme-spacing', '/ankh/theme/spacing', 'spacing'),
    themeSectionRoute(input.themeRadii, 'theme-radii', '/ankh/theme/radii', 'radii'),
    themeSectionRoute(input.themeShadows, 'theme-shadows', '/ankh/theme/shadows', 'shadows'),
    ...RECIPE_ROUTES,
    input.uiNode
      ? { availability: 'manifest-ready', id: 'properties', pathname: '/ankh/properties/:nodeId' }
      : unavailable(
          'properties',
          '/ankh/properties/:nodeId',
          'The owner has not supplied a selected UiNode value and Runtime state path.',
        ),
    input.componentDataBindingRegistry
      ? { availability: 'manifest-ready', id: 'bindings', pathname: '/ankh/bindings/:nodeId' }
      : unavailable(
          'bindings',
          '/ankh/bindings/:nodeId',
          'The owner has not supplied a selected binding registry value and Runtime state path.',
        ),
  ];
}

/*** Report only the owner values that remain unavailable to this portable configuration. */
function ownerGaps(
  input: Parameters<typeof createAnkhAuthoringRoutes>[0],
): readonly AnkhAuthoringOwnerGap[] {
  return [
    {
      routeIds: ['media'],
      summary:
        'A published storage/import capability and host request context are required before media mutations can be rendered as actions.',
    },
    ...(input.media
      ? []
      : [
          {
            routeIds: ['media'] as const,
            summary:
              'An owner-supplied manifest is required to derive the media inventory, references, and usage context.',
          },
        ]),
    ...missingScreenDetailGap(input),
    ...themeSectionGaps(input),
    {
      routeIds: ['theme-component', 'theme-pattern'],
      summary:
        'Published recipe descriptors and owner route inputs are required for recipe-specific screens.',
    },
    ...missingGap(
      input.screenRegistry,
      ['screens'],
      'An owner-supplied ScreenRegistry value and Runtime state path are required.',
    ),
    ...missingGap(
      input.uiNode,
      ['properties'],
      'An owner-supplied selected UiNode value and Runtime state path are required.',
    ),
    ...missingGap(
      input.componentDataBindingRegistry,
      ['bindings'],
      'An owner-supplied ComponentDataBindingRegistry value and Runtime state path are required.',
    ),
  ];
}

/*** Keep each absent optional ThemeConfig token section visible as its own owner gap. */
function themeSectionGaps(
  input: Parameters<typeof createAnkhAuthoringRoutes>[0],
): readonly AnkhAuthoringOwnerGap[] {
  return themeSectionGapInputs(input).flatMap(({ projection, routeId, section }) =>
    missingGap(
      projection,
      [routeId],
      `The supplied ThemeConfig has no ${section} token overrides.`,
    ),
  );
}

/*** Associate each optional ThemeConfig token projection with its route identity. */
function themeSectionGapInputs(input: Parameters<typeof createAnkhAuthoringRoutes>[0]): readonly {
  projection: undefined | { readonly node: UiNode };
  routeId: AnkhAuthoringRouteId;
  section: string;
}[] {
  return [
    { projection: input.themeTypography, routeId: 'theme-typography', section: 'typography' },
    { projection: input.themeSpacing, routeId: 'theme-spacing', section: 'spacing' },
    { projection: input.themeRadii, routeId: 'theme-radii', section: 'radii' },
    { projection: input.themeShadows, routeId: 'theme-shadows', section: 'shadows' },
  ];
}

/*** Make screen detail available only when the host supplies its actual selected-screen context. */
function screenDetailRoute(
  input: Parameters<typeof createAnkhAuthoringRoutes>[0],
): AnkhAuthoringRoute {
  return screenDetailReady(input)
    ? { availability: 'manifest-ready', id: 'screen-detail', pathname: '/ankh/screens/:screenId' }
    : unavailable(
        'screen-detail',
        '/ankh/screens/:screenId',
        'The owner has not supplied selected screen metadata and screen requirements with Runtime state paths.',
      );
}

/*** Check the precise pair of owner projections that define selected-screen detail. */
function screenDetailReady(input: Parameters<typeof createAnkhAuthoringRoutes>[0]): boolean {
  return input.metadata !== undefined && input.requirements !== undefined;
}

/*** Report the exact selected-screen context that remains absent from a screen-detail route. */
function missingScreenDetailGap(
  input: Parameters<typeof createAnkhAuthoringRoutes>[0],
): readonly AnkhAuthoringOwnerGap[] {
  return screenDetailReady(input)
    ? []
    : [
        {
          routeIds: ['screen-detail'],
          summary:
            'An owner-supplied selected screen metadata and screen requirements value with Runtime state paths are required.',
        },
      ];
}

/*** Make a theme section available only when its optional ThemeConfig value is actually supplied. */
function themeSectionRoute(
  projection: undefined | { readonly node: UiNode },
  id: Extract<AnkhAuthoringRouteId, `theme-${string}`>,
  pathname: string,
  section: string,
): AnkhAuthoringRoute {
  return projection
    ? { availability: 'manifest-ready', id, pathname }
    : unavailable(id, pathname, `The supplied ThemeConfig has no ${section} token overrides.`);
}

/*** Produce one owner gap only when the corresponding canonical owner value was not supplied. */
function missingGap(
  projection: undefined | { readonly node: UiNode },
  routeIds: readonly AnkhAuthoringRouteId[],
  summary: string,
): readonly AnkhAuthoringOwnerGap[] {
  return projection ? [] : [{ routeIds, summary }];
}

/*** Record one route that remains unavailable until its responsible owner publishes the missing boundary. */
function unavailable(
  id: AnkhAuthoringRouteId,
  pathname: string,
  reason: string,
): AnkhAuthoringRoute {
  return { availability: 'unavailable', id, pathname, reason };
}
