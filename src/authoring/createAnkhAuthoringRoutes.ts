import type { UiNode } from '@ankhorage/contracts';

import type {
  AnkhAuthoringOwnerGap,
  AnkhAuthoringRoute,
  AnkhAuthoringRouteId,
} from '../types/ankh-authoring.js';

/*** Create the portable route catalogue and owner gaps from the values the host supplied. */
export function createAnkhAuthoringRoutes(input: {
  readonly componentDataBindingRegistry: undefined | { readonly node: UiNode };
  readonly componentRecipe:
    | undefined
    | {
        readonly readOnlyFields: readonly string[];
        readonly recipeName: string;
        readonly tokenDiagnostic?: string;
      }
    | { readonly reason: string };
  readonly masterDetail: undefined | { readonly node: UiNode } | { readonly reason: string };
  readonly media: UiNode | undefined;
  /*** Whether the host supplied both device import and stored-asset replacement with context. */
  readonly mediaStorageOperations: boolean;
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

const PATTERN_ROUTE = unavailable(
  'theme-pattern',
  '/ankh/theme/patterns/:recipeName',
  'ZORA publishes no pattern recipe metadata.',
);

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
    componentRecipeRoute(input),
    PATTERN_ROUTE,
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
    masterDetailRoute(input),
  ];
}

/*** Report only the owner values that remain unavailable to this portable configuration. */
function ownerGaps(
  input: Parameters<typeof createAnkhAuthoringRoutes>[0],
): readonly AnkhAuthoringOwnerGap[] {
  return [
    ...(input.mediaStorageOperations
      ? []
      : [
          {
            routeIds: ['media'] as const,
            summary:
              'A published storage/import capability is required before device uploads or stored files can be changed from the media pool.',
          },
        ]),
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
    ...masterDetailGaps(input),
    ...themeSectionGaps(input),
    ...componentRecipeGaps(input),
    { routeIds: ['theme-pattern'], summary: 'Published pattern recipe metadata is required.' },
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

const MASTER_DETAIL_UNSUPPLIED =
  'An owner-supplied manifest Stack and Runtime state path are required.';

/*** Make master-detail authoring available only for a projected, host-selected Stack. */
function masterDetailRoute(
  input: Parameters<typeof createAnkhAuthoringRoutes>[0],
): AnkhAuthoringRoute {
  const { masterDetail } = input;
  const pathname = '/ankh/navigation/master-detail';
  if (masterDetail && 'node' in masterDetail)
    return { availability: 'manifest-ready', id: 'master-detail', pathname };
  return unavailable('master-detail', pathname, masterDetail?.reason ?? MASTER_DETAIL_UNSUPPLIED);
}

/*** Report why the master-detail relationship of the selected Stack cannot be authored. */
function masterDetailGaps(
  input: Parameters<typeof createAnkhAuthoringRoutes>[0],
): readonly AnkhAuthoringOwnerGap[] {
  const { masterDetail } = input;
  if (masterDetail && 'node' in masterDetail) return [];
  return [
    { routeIds: ['master-detail'], summary: masterDetail?.reason ?? MASTER_DETAIL_UNSUPPLIED },
  ];
}

/*** Make the component recipe route available only for a projected, route-selected recipe. */
function componentRecipeRoute(
  input: Parameters<typeof createAnkhAuthoringRoutes>[0],
): AnkhAuthoringRoute {
  const recipe = input.componentRecipe;
  const pathname = '/ankh/theme/components/:recipeName';
  if (recipe && !('reason' in recipe))
    return { availability: 'manifest-ready', id: 'theme-component', pathname };
  return unavailable(
    'theme-component',
    pathname,
    recipe?.reason ?? 'The host has not selected a component recipe.',
  );
}

/*** Report an unprojected recipe, or the token fields its owner metadata cannot make editable. */
function componentRecipeGaps(
  input: Parameters<typeof createAnkhAuthoringRoutes>[0],
): readonly AnkhAuthoringOwnerGap[] {
  const recipe = input.componentRecipe;
  const routeIds = ['theme-component'] as const;
  if (recipe === undefined)
    return [{ routeIds, summary: 'A host-selected component recipe name is required.' }];
  if ('reason' in recipe) return [{ routeIds, summary: recipe.reason }];
  if (recipe.readOnlyFields.length === 0) return [];
  return [
    {
      routeIds,
      summary: `${recipe.recipeName} ${recipe.readOnlyFields.join(', ')} stay read-only because ${
        recipe.tokenDiagnostic === undefined
          ? 'ZORA offers no options for their token family.'
          : `the theme does not compile: ${recipe.tokenDiagnostic}`
      }`,
    },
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
