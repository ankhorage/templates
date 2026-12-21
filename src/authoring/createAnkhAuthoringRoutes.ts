import type { UiNode } from '@ankhorage/contracts';

import type {
  AnkhAuthoringOwnerGap,
  AnkhAuthoringRoute,
  AnkhAuthoringRouteId,
} from '../types/ankh-authoring.js';

/*** Create the portable route catalogue and owner gaps from the values the host supplied. */
export function createAnkhAuthoringRoutes(input: {
  readonly componentDataBindingRegistry: undefined | { readonly node: UiNode };
  readonly screenRegistry: undefined | { readonly node: UiNode };
  readonly uiNode: undefined | { readonly node: UiNode };
}): {
  readonly ownerGaps: readonly AnkhAuthoringOwnerGap[];
  readonly routes: readonly AnkhAuthoringRoute[];
} {
  return { ownerGaps: ownerGaps(input), routes: routes(input) };
}

const CORE_ROUTES: readonly AnkhAuthoringRoute[] = [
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
    ...CORE_ROUTES,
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
