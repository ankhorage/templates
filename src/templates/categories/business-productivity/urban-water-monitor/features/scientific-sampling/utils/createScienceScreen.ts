import type { ComponentDataBindingRegistry } from '@ankhorage/contracts';

import { createHeadingNode } from '../../../../../../../internal/createHeadingNode.js';
import { createNavigateBinding } from '../../../../../../../internal/createNavigateBinding.js';
import { createTextNode } from '../../../../../../../internal/createTextNode.js';
import { SCIENCE_ROUTES } from '../constants/sampling.js';
import type { ScienceScreen, ScienceSection } from '../types/sampling.js';

interface ScreenInput {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly sections: readonly ScienceSection[];
  /** Collections needed by selections that no table of the screen shows. */
  readonly lists?: ScienceSection['lists'];
}

/*** Assemble one scientific screen with local navigation and one loader per collection read. */
export default function createScienceScreen(input: ScreenInput): ScienceScreen {
  const links = SCIENCE_ROUTES.filter(({ screenId }) => screenId !== input.id).map((route) => ({
    route,
    nodeId: `${input.id}-open-${route.name}`,
  }));
  const loaders = [
    ...(input.lists ?? []),
    ...input.sections.flatMap(({ lists }) => lists ?? []),
  ].map(({ loader }) => loader);
  const bindings: ComponentDataBindingRegistry = Object.fromEntries([
    ...input.sections.flatMap(({ bindings: own }) => Object.entries(own ?? {})),
    ...links.map(({ route, nodeId }) => [
      nodeId,
      createNavigateBinding(nodeId, 'Button', route.path),
    ]),
  ]);
  return {
    screen: {
      id: input.id,
      name: input.title,
      title: input.title,
      description: input.description,
      dataLoaders: [...new Map(loaders.map((loader) => [loader.result, loader])).values()],
      root: {
        id: `${input.id}-root`,
        type: 'Screen',
        props: { width: 'default', scroll: true },
        children: [
          createHeadingNode(`${input.id}-title`, input.title, 1),
          createTextNode(`${input.id}-lead`, input.description, 'lead'),
          ...input.sections.flatMap(({ nodes }) => nodes),
          ...links.map(({ route, nodeId }) => ({
            id: nodeId,
            type: 'Button',
            props: { children: route.label, variant: 'outline' },
          })),
        ],
      },
    },
    bindings,
  };
}
