import type { ComponentDataBindingRegistry } from '@ankhorage/contracts';

import createAcquisitionSignOutBinding from './createAcquisitionSignOutBinding.js';

/*** Bind a detail AppBar to the host history, returning to its master route when there is none. */
export default function createAcquisitionDetailAppBarBindings(
  prefix: string,
  masterRouteName: string,
): ComponentDataBindingRegistry {
  return {
    [`${prefix}-sign-out`]: createAcquisitionSignOutBinding(`${prefix}-sign-out`),
    [`${prefix}-app-bar`]: {
      componentId: `${prefix}-app-bar`,
      componentType: 'AppBar',
      props: {
        showBack: {
          value: {
            kind: 'fallback',
            value: { capability: 'navigator.route', path: 'canGoBack' },
            fallback: { kind: 'literal', value: false },
          },
        },
      },
      events: {
        back: [
          {
            target: {
              capability: 'navigator.back',
              input: {
                fallback: {
                  kind: 'object',
                  fields: { route: { kind: 'literal', value: masterRouteName } },
                },
              },
            },
          },
        ],
      },
    },
  };
}
